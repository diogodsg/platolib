import { Hono } from "hono";
import { Database } from "bun:sqlite";
import { createApi } from "./api.ts";
import { DB_PATH } from "../db/index.ts";

const PORT = Number(process.env.PORT ?? 5178);
const WEB_DIST = new URL("../../web/dist/", import.meta.url).pathname;

if (!(await Bun.file(DB_PATH).exists())) {
  console.error(
    `Banco não encontrado em ${DB_PATH}.\nRode "bun run ingest" antes de subir o servidor.`,
  );
  process.exit(1);
}

// O servidor só lê o corpus; as anotações é que escrevem. Sem readonly porque
// annotation e reading_state precisam de escrita, mas o corpus nunca é alterado
// em tempo de execução — só pela ingestão.
const db = new Database(DB_PATH, { readwrite: true });
db.exec("PRAGMA foreign_keys = ON");
db.exec("PRAGMA journal_mode = WAL");

const app = new Hono();

app.route("/api", createApi(db));

app.get("/api/health", (c) => c.json({ ok: true }));

// Em produção serve o build do Vite; em desenvolvimento o Vite serve e faz
// proxy de /api para cá.
app.get("*", async (c) => {
  const path = c.req.path === "/" ? "/index.html" : c.req.path;
  const file = Bun.file(WEB_DIST + path.replace(/^\//, ""));
  if (await file.exists()) return new Response(file);
  const index = Bun.file(`${WEB_DIST}index.html`);
  if (await index.exists()) return new Response(index);
  return c.text(
    "Front ainda não construído. Rode \"bun run web\" para desenvolvimento ou \"bun run build\".",
    404,
  );
});

export default { port: PORT, fetch: app.fetch, idleTimeout: 60 };

console.log(`Biblioteca de Platão — http://localhost:${PORT}`);
