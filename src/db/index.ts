import { Database } from "bun:sqlite";

export const DB_PATH =
  process.env.BIB_DB ?? new URL("../../data/platao.db", import.meta.url).pathname;

const SCHEMA_PATH = new URL("./schema.sql", import.meta.url).pathname;

/**
 * Colunas acrescentadas depois que o esquema já existia em disco.
 *
 * `CREATE TABLE IF NOT EXISTS` não altera tabela existente, então uma coluna
 * nova só chegaria a um banco antigo recriando tudo — o que apagaria destaques
 * e notas. Cada entrada aqui é aplicada se faltar.
 */
const MIGRATIONS: Array<{ table: string; column: string; ddl: string }> = [
  {
    table: "block",
    column: "approx",
    ddl: "ALTER TABLE block ADD COLUMN approx INTEGER NOT NULL DEFAULT 0",
  },
];

/**
 * Dá `slug` à edição e troca a chave única de (obra, idioma) para (obra, slug).
 *
 * A restrição antiga proibia duas traduções na mesma língua, o que impedia ter
 * o Nunes e uma tradução nova lado a lado. Mudar uma restrição UNIQUE no SQLite
 * exige recriar a tabela; os ids são preservados na cópia, de modo que `block`
 * e `annotation`, que apontam para eles, continuam válidos.
 */
function migrateEditionSlug(db: Database): void {
  const cols = db.query(`PRAGMA table_info(edition)`).all() as Array<{ name: string }>;
  if (cols.length === 0 || cols.some((c) => c.name === "slug")) return;

  db.exec("PRAGMA foreign_keys = OFF");
  // Sem `legacy_alter_table`, o RENAME do SQLite reescreve as chaves
  // estrangeiras das OUTRAS tabelas para apontar ao nome novo — `block` passava
  // a referenciar `edition_legacy`, que a migração apaga logo depois, e o banco
  // ficava inutilizável com "no such table: main.edition_legacy".
  db.exec("PRAGMA legacy_alter_table = ON");
  db.transaction(() => {
    db.exec("ALTER TABLE edition RENAME TO edition_legacy");
    db.exec(`
      CREATE TABLE edition (
        id         INTEGER PRIMARY KEY,
        work_id    INTEGER NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        slug       TEXT    NOT NULL,
        lang       TEXT    NOT NULL CHECK (lang IN ('grc','eng','por')),
        label      TEXT    NOT NULL,
        translator TEXT,
        editor     TEXT,
        source     TEXT    NOT NULL,
        license    TEXT    NOT NULL,
        generated  INTEGER NOT NULL DEFAULT 0,
        seq        INTEGER NOT NULL DEFAULT 0,
        UNIQUE (work_id, slug)
      )`);
    db.exec(`
      INSERT INTO edition (id, work_id, slug, lang, label, translator, editor,
                           source, license, generated, seq)
      SELECT id, work_id,
             CASE lang WHEN 'grc' THEN 'burnet' WHEN 'eng' THEN 'loeb' ELSE 'nunes' END,
             lang, label, translator, editor, source, license, 0,
             CASE lang WHEN 'grc' THEN 0 WHEN 'eng' THEN 1 ELSE 2 END
        FROM edition_legacy`);
    db.exec("DROP TABLE edition_legacy");
  })();
  db.exec("PRAGMA legacy_alter_table = OFF");
  db.exec("PRAGMA foreign_keys = ON");
}

function migrate(db: Database): void {
  for (const m of MIGRATIONS) {
    const cols = db.query(`PRAGMA table_info(${m.table})`).all() as Array<{ name: string }>;
    if (cols.length === 0) continue; // tabela ainda não existe: o schema cuida
    if (!cols.some((c) => c.name === m.column)) db.exec(m.ddl);
  }
  migrateEditionSlug(db);
}

/** Abre o banco e aplica o esquema. Idempotente: todo DDL é IF NOT EXISTS. */
export async function open(path: string = DB_PATH): Promise<Database> {
  const db = new Database(path, { create: true });
  db.exec(await Bun.file(SCHEMA_PATH).text());
  migrate(db);
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}
