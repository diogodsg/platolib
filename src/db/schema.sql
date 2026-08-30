-- Esquema da Biblioteca de Platão.
--
-- Princípio: `section` é a espinha compartilhada. Ela pertence à OBRA, não à
-- edição, e é a união das referências Stephanus de todas as edições. É o que
-- torna a visão paralela uma junção por chave e permite que uma anotação feita
-- no inglês seja localizável no grego.

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS work (
  id             INTEGER PRIMARY KEY,
  tlg            TEXT    NOT NULL UNIQUE,
  slug           TEXT    NOT NULL UNIQUE,
  title_grc      TEXT    NOT NULL,
  title_en       TEXT    NOT NULL,
  title_pt       TEXT    NOT NULL,
  tetralogy      INTEGER NOT NULL,
  authenticity   TEXT    NOT NULL CHECK (authenticity IN ('genuine','disputed','spurious')),
  seq            INTEGER NOT NULL,
  section_count  INTEGER NOT NULL DEFAULT 0,
  stephanus_first TEXT,
  stephanus_last  TEXT
);

CREATE TABLE IF NOT EXISTS edition (
  id         INTEGER PRIMARY KEY,
  work_id    INTEGER NOT NULL REFERENCES work(id) ON DELETE CASCADE,
  -- Identifica a edição, não o idioma: `burnet`, `loeb`, `nunes`, `ia`.
  -- É o que permite mais de uma tradução na mesma língua.
  slug       TEXT    NOT NULL,
  lang       TEXT    NOT NULL CHECK (lang IN ('grc','eng','por')),
  label      TEXT    NOT NULL,
  translator TEXT,
  editor     TEXT,
  source     TEXT    NOT NULL,
  license    TEXT    NOT NULL,
  -- 1 quando o texto foi gerado por modelo de linguagem, não por tradutor
  -- humano. Fica registrado no dado, não só na etiqueta da interface.
  generated  INTEGER NOT NULL DEFAULT 0,
  -- Ordem de exibição das colunas: original à esquerda, traduções à direita.
  seq        INTEGER NOT NULL DEFAULT 0,
  UNIQUE (work_id, slug)
);

CREATE TABLE IF NOT EXISTS section (
  id        INTEGER PRIMARY KEY,
  work_id   INTEGER NOT NULL REFERENCES work(id) ON DELETE CASCADE,
  stephanus TEXT    NOT NULL,
  page      INTEGER,
  letter    TEXT,
  -- Divisão estrutural da obra: livro da República, número da carta.
  part      TEXT,
  seq       INTEGER NOT NULL,
  UNIQUE (work_id, stephanus)
);

CREATE INDEX IF NOT EXISTS idx_section_work_seq ON section(work_id, seq);

CREATE TABLE IF NOT EXISTS block (
  id         INTEGER PRIMARY KEY,
  section_id INTEGER NOT NULL REFERENCES section(id) ON DELETE CASCADE,
  edition_id INTEGER NOT NULL REFERENCES edition(id) ON DELETE CASCADE,
  seq        INTEGER NOT NULL,
  speaker    TEXT,
  html       TEXT NOT NULL,
  plain      TEXT NOT NULL,
  -- Cópia sem acentos e em minúsculas de `plain`, com o MESMO comprimento.
  -- É o que vai ao índice; ver src/db/normalize.ts para o porquê.
  search     TEXT NOT NULL,
  -- Notas do tradutor, JSON [{idx, text}]. Ficam fora de `plain` de propósito:
  -- a erudição da Loeb não deve aparecer na busca como se fosse texto de Platão.
  notes      TEXT,
  -- 1 quando o limite da seção foi estimado em vez de lido.
  -- Só ocorre na edição portuguesa, cuja ancoragem vem de OCR da marginália:
  -- onde o marcador impresso não foi legível, a posição é interpolada entre os
  -- vizinhos. O leitor sinaliza isso em vez de fingir precisão que não tem.
  approx     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_block_section ON block(section_id, edition_id, seq);
CREATE INDEX IF NOT EXISTS idx_block_edition ON block(edition_id);

CREATE TABLE IF NOT EXISTS annotation (
  id           INTEGER PRIMARY KEY,
  section_id   INTEGER NOT NULL REFERENCES section(id) ON DELETE CASCADE,
  edition_id   INTEGER NOT NULL REFERENCES edition(id) ON DELETE CASCADE,
  -- Deslocamentos em caracteres sobre o texto plano da seção naquela edição.
  anchor_start INTEGER NOT NULL,
  anchor_end   INTEGER NOT NULL,
  -- Texto citado, guardado para reancorar caso o parser mude.
  quote        TEXT    NOT NULL,
  color        TEXT    NOT NULL DEFAULT 'yellow',
  note         TEXT,
  created_at   TEXT    NOT NULL,
  updated_at   TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_annotation_section ON annotation(section_id);
CREATE INDEX IF NOT EXISTS idx_annotation_edition ON annotation(edition_id);

CREATE TABLE IF NOT EXISTS reading_state (
  work_id         INTEGER PRIMARY KEY REFERENCES work(id) ON DELETE CASCADE,
  edition_id      INTEGER REFERENCES edition(id) ON DELETE SET NULL,
  last_section_id INTEGER REFERENCES section(id) ON DELETE SET NULL,
  pct             REAL    NOT NULL DEFAULT 0,
  status          TEXT    NOT NULL DEFAULT 'unread'
                          CHECK (status IN ('unread','reading','done')),
  updated_at      TEXT    NOT NULL
);

-- Busca. Indexa `block.search` (já sem acentos) e não `block.plain`, porque o
-- unicode61 do SQLite não remove diacríticos gregos nem com remove_diacritics=2.
-- A consulta é normalizada do mesmo jeito antes de chegar aqui.
CREATE VIRTUAL TABLE IF NOT EXISTS block_fts USING fts5(
  search,
  content = 'block',
  content_rowid = 'id',
  tokenize = "unicode61 remove_diacritics 2"
);

CREATE TRIGGER IF NOT EXISTS block_ai AFTER INSERT ON block BEGIN
  INSERT INTO block_fts(rowid, search) VALUES (new.id, new.search);
END;
CREATE TRIGGER IF NOT EXISTS block_ad AFTER DELETE ON block BEGIN
  INSERT INTO block_fts(block_fts, rowid, search) VALUES ('delete', old.id, old.search);
END;
CREATE TRIGGER IF NOT EXISTS block_au AFTER UPDATE ON block BEGIN
  INSERT INTO block_fts(block_fts, rowid, search) VALUES ('delete', old.id, old.search);
  INSERT INTO block_fts(rowid, search) VALUES (new.id, new.search);
END;
