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

function migrate(db: Database): void {
  for (const m of MIGRATIONS) {
    const cols = db.query(`PRAGMA table_info(${m.table})`).all() as Array<{ name: string }>;
    if (cols.length === 0) continue; // tabela ainda não existe: o schema cuida
    if (!cols.some((c) => c.name === m.column)) db.exec(m.ddl);
  }
}

/** Abre o banco e aplica o esquema. Idempotente: todo DDL é IF NOT EXISTS. */
export async function open(path: string = DB_PATH): Promise<Database> {
  const db = new Database(path, { create: true });
  db.exec(await Bun.file(SCHEMA_PATH).text());
  migrate(db);
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}
