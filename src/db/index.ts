import { Database } from "bun:sqlite";

export const DB_PATH =
  process.env.BIB_DB ?? new URL("../../data/platao.db", import.meta.url).pathname;

const SCHEMA_PATH = new URL("./schema.sql", import.meta.url).pathname;

/** Abre o banco e aplica o esquema. Idempotente: todo DDL é IF NOT EXISTS. */
export async function open(path: string = DB_PATH): Promise<Database> {
  const db = new Database(path, { create: true });
  db.exec(await Bun.file(SCHEMA_PATH).text());
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}
