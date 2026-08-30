# Biblioteca de Platão

O corpus completo de Platão — 36 obras — em grego e inglês, alinhados pela paginação
Stephanus, com destaques, notas e busca em todo o acervo. Roda localmente.

![36 diálogos agrupados pelas tetralogias de Trasilo](docs/biblioteca.png)

## Como rodar

```bash
bun install
bun run ingest      # baixa o TEI do Perseus e monta o banco (~2 min na 1ª vez)
bun run server      # API em :5178
bun run web         # leitor em :5177
```

Abra <http://localhost:5177>.

Para uso normal, sem os dois processos:

```bash
bun run build && bun run start   # tudo em :5178
```

## O que ele faz

**Leitura paralela.** Grego e inglês lado a lado, travados pela seção Stephanus. Não há
alinhamento heurístico: o Perseus marca `<milestone unit="section" resp="Stephanus" n="514a"/>`
nas duas edições, então o paralelo é uma junção por chave. A *República* tem 1355 seções em
grego e 1355 em inglês.

**Destaques e notas.** Selecione um trecho e escolha uma cor. As anotações são ancoradas na
seção Stephanus, não em posição de página, então sobrevivem à troca de edição e podem ser
citadas como `A República 514a`.

**Busca sem acento.** `δικαιοσυνη` encontra `δικαιοσύνη`, e também as formas flexionadas
como `δικαιοσύνῃ`. O resultado vem citado em Stephanus e com a acentuação original.

**Autenticidade visível.** A borda da capa distingue o que a crítica considera autêntico
(sólida), duvidoso (tracejada) e espúrio (pontilhada) — o Hiparco não é apresentado no mesmo
pé que o Fédon. As cores agrupam as nove tetralogias de Trasilo.

## Atalhos

| Tecla | Ação |
|---|---|
| `P` | alterna a visão paralela |
| `B` | mostra ou esconde a barra de destaques |
| `Esc` | fecha o que estiver aberto |

## Arquitetura

```
src/ingest/   baixa o TEI do Perseus, converte, popula o SQLite — roda uma vez
src/db/       esquema e normalização para busca
src/server/   API Hono sobre o SQLite
src/shared/   tipos usados pela API e pelo leitor
web/          o leitor (React 19, Vite 8, Tailwind 4)
data/         TEI em cache e platao.db (fora do git)
```

O ponto de todo o desenho está em `src/db/schema.sql`: `section` pertence à **obra**, não à
edição. É o que torna o paralelo, a anotação entre idiomas e a citação canônica consequências
do modelo em vez de recursos a implementar.

Duas decisões contraintuitivas estão documentadas onde importam:
`src/ingest/build.ts` explica por que a espinha é a união das edições e não a interseção, e
`src/db/normalize.ts` explica por que existe uma coluna de busca separada.

## Fontes

- **Grego** — edição de John Burnet, via [Perseus Digital Library](https://github.com/PerseusDL/canonical-greekLit) (`tlg0059`)
- **Inglês** — Loeb Classical Library: Paul Shorey (*República*), W.R.M. Lamb e H.N. Fowler
  (demais), via Perseus

Ambas sob CC BY-SA 3.0, Trustees of Tufts University.

## Português

A tradução de Carlos Alberto Nunes não está incluída, e por um motivo verificado: os PDFs da
UFPA são digitalizações **sem camada de texto** (187 caracteres em 187 páginas) e o OCR
disponível no Archive.org está corrompido — `guando` por *quando*, `bomem` por *homem* — com
os números Stephanus marginais destruídos em coisas como `Slóa` e `Ss2da`.

Recuperá-la é um projeto de dados por si só, e o caminho não é ler a margem: é alinhar o
parágrafo português contra o inglês já etiquetado em Stephanus. A arquitetura já tem o lugar
reservado — basta uma terceira `edition` apontando para as mesmas `section`.

Nota legal: Nunes morreu em 1983 e está protegido no Brasil até 2054. Para uso pessoal e
self-hosted não há problema; publicar seria outra conversa.
