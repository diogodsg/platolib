import { Hono } from "hono";
import type { Database } from "bun:sqlite";
import { normalize, snippetFrom } from "../db/normalize.ts";
import type {
  Annotation, Block, Lang, Section, SearchHit, WorkSummary,
} from "../shared/types.ts";

// Marcadores do highlight() do FTS5. Caracteres de controle porque não podem
// ocorrer no texto de Platão, então nunca colidem com o conteúdo.
const OPEN = "\u0002";
const CLOSE = "\u0003";

const now = () => new Date().toISOString();

function parseNotes(raw: string | null) {
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Converte a consulta do usuário em uma expressão FTS5 segura.
 *
 * A entrada é normalizada (sem acentos) para casar com o índice, e cada termo
 * vira uma frase entre aspas. Isso serve a dois propósitos: impede que
 * caracteres como `*`, `:` ou `"` sejam interpretados como sintaxe do FTS5 — o
 * que quebraria a consulta com erro — e mantém o comportamento previsível, com
 * todos os termos obrigatórios. Aspas duplas no texto viram duplas escapadas.
 */
export function toFtsQuery(input: string): string | null {
  const terms = normalize(input)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 0);
  if (terms.length === 0) return null;
  return terms.map((t) => `"${t.replace(/"/g, '""')}"`).join(" AND ");
}

export function createApi(db: Database) {
  const api = new Hono();

  // ---------------------------------------------------------------- biblioteca

  const qWorks = db.query(`
    SELECT w.*,
           COALESCE(r.pct, 0)        AS pct,
           COALESCE(r.status,'unread') AS status,
           (SELECT count(*) FROM annotation a
              JOIN section s ON s.id = a.section_id
             WHERE s.work_id = w.id)  AS annotation_count
      FROM work w
      LEFT JOIN reading_state r ON r.work_id = w.id
     ORDER BY w.seq`);

  const qEditions = db.query(
    `SELECT id, work_id, slug, lang, label, translator, editor, license, generated, seq
       FROM edition ORDER BY seq, slug`,
  );

  function loadWorks(): WorkSummary[] {
    const editions = qEditions.all() as any[];
    const byWork = new Map<number, any[]>();
    for (const e of editions) {
      const list = byWork.get(e.work_id) ?? [];
      list.push({
        id: e.id, slug: e.slug, lang: e.lang, label: e.label,
        translator: e.translator, editor: e.editor, license: e.license,
        generated: e.generated === 1, seq: e.seq,
      });
      byWork.set(e.work_id, list);
    }
    return (qWorks.all() as any[]).map((w) => ({
      id: w.id,
      slug: w.slug,
      tlg: w.tlg,
      titleGrc: w.title_grc,
      titleEn: w.title_en,
      titlePt: w.title_pt,
      tetralogy: w.tetralogy,
      authenticity: w.authenticity,
      sectionCount: w.section_count,
      stephanusFirst: w.stephanus_first,
      stephanusLast: w.stephanus_last,
      editions: byWork.get(w.id) ?? [],
      pct: w.pct,
      status: w.status,
      annotationCount: w.annotation_count,
    }));
  }

  api.get("/library", (c) => c.json({ works: loadWorks() }));

  // ---------------------------------------------------------------------- obra

  const qWork = db.query(`SELECT id FROM work WHERE slug = ?`);

  function requireWork(slug: string) {
    const row = qWork.get(slug) as { id: number } | null;
    return row?.id ?? null;
  }

  api.get("/works/:slug", (c) => {
    const slug = c.req.param("slug");
    const work = loadWorks().find((w) => w.slug === slug);
    if (!work) return c.json({ error: "obra não encontrada" }, 404);
    const parts = db
      .query(
        `SELECT part, min(seq) AS seq, min(stephanus) AS first
           FROM section WHERE work_id = ? AND part IS NOT NULL
          GROUP BY part ORDER BY seq`,
      )
      .all(work.id) as any[];
    return c.json({ work, parts });
  });

  // ---------------------------------------------------------------------- texto

  const qSections = db.query(`
    SELECT id, stephanus, page, letter, part, seq
      FROM section WHERE work_id = ? AND seq >= ? ORDER BY seq LIMIT ?`);

  /**
   * Texto de uma obra por janela de seções.
   *
   * Um único endpoint serve tanto a leitura simples quanto a visão paralela: a
   * diferença é só quantas edições o cliente pede em `editions`. Como as seções
   * são compartilhadas, o paralelo não precisa de rota nem de alinhamento
   * próprios.
   */
  api.get("/works/:slug/text", (c) => {
    const workId = requireWork(c.req.param("slug"));
    if (workId === null) return c.json({ error: "obra não encontrada" }, 404);

    // Recebe SLUGS de edição, não idiomas: com duas traduções em português, o
    // idioma deixou de identificar uma coluna.
    const wanted = (c.req.query("editions") ?? "burnet,loeb")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (wanted.length === 0) return c.json({ error: "nenhuma edição pedida" }, 400);

    const from = Math.max(0, Number(c.req.query("from") ?? 0) || 0);
    const limit = Math.min(400, Math.max(1, Number(c.req.query("limit") ?? 60) || 60));

    const rows = qSections.all(workId, from, limit) as any[];
    if (rows.length === 0) {
      return c.json({ sections: [], total: 0, from, hasMore: false });
    }

    const ids = rows.map((r) => r.id);
    const placeholders = ids.map(() => "?").join(",");
    const editionPlaceholders = wanted.map(() => "?").join(",");
    const blocks = db
      .query(
        `SELECT b.id, b.section_id, b.edition_id, b.seq, b.speaker, b.html, b.plain,
                b.notes, b.approx, e.lang, e.slug AS edition
           FROM block b JOIN edition e ON e.id = b.edition_id
          WHERE b.section_id IN (${placeholders}) AND e.slug IN (${editionPlaceholders})
            AND e.work_id = ?
          ORDER BY e.seq, b.seq`,
      )
      .all(...ids, ...wanted, workId) as any[];

    const bySection = new Map<number, Record<string, Block[]>>();
    for (const b of blocks) {
      const texts = bySection.get(b.section_id) ?? {};
      const list = texts[b.edition as string] ?? [];
      list.push({
        id: b.id,
        editionId: b.edition_id,
        edition: b.edition,
        lang: b.lang,
        seq: b.seq,
        speaker: b.speaker,
        html: b.html,
        plain: b.plain,
        notes: parseNotes(b.notes),
        approx: b.approx === 1,
      });
      texts[b.edition as string] = list;
      bySection.set(b.section_id, texts);
    }

    const total = (
      db.query(`SELECT count(*) AS c FROM section WHERE work_id = ?`).get(workId) as any
    ).c as number;

    const sections: Section[] = rows.map((r) => ({
      id: r.id,
      stephanus: r.stephanus,
      page: r.page,
      letter: r.letter,
      part: r.part,
      seq: r.seq,
      texts: bySection.get(r.id) ?? {},
    }));

    return c.json({
      sections,
      total,
      from,
      hasMore: from + rows.length < total,
    });
  });

  /** Resolve "515a" para o índice de seção, usado para pular direto na leitura. */
  api.get("/works/:slug/locate", (c) => {
    const workId = requireWork(c.req.param("slug"));
    if (workId === null) return c.json({ error: "obra não encontrada" }, 404);
    const ref = normalize(c.req.query("stephanus") ?? "").replace(/\s+/g, "");
    const row = db
      .query(`SELECT id, seq, stephanus FROM section WHERE work_id = ? AND lower(stephanus) = ?`)
      .get(workId, ref) as any;
    if (!row) {
      // Sem a letra: cai na primeira seção da página Stephanus.
      const page = Number(ref.replace(/[a-e]$/, ""));
      const alt = db
        .query(`SELECT id, seq, stephanus FROM section WHERE work_id = ? AND page = ? ORDER BY seq LIMIT 1`)
        .get(workId, page) as any;
      if (!alt) return c.json({ error: "referência não encontrada" }, 404);
      return c.json(alt);
    }
    return c.json(row);
  });

  // --------------------------------------------------------------------- busca

  api.get("/search", (c) => {
    const raw = (c.req.query("q") ?? "").trim();
    const match = toFtsQuery(raw);
    if (!match) return c.json({ query: raw, total: 0, hits: [] });

    const lang = c.req.query("lang");
    const slug = c.req.query("work");
    const limit = Math.min(200, Math.max(1, Number(c.req.query("limit") ?? 50) || 50));

    const filters: string[] = [];
    const params: any[] = [match];
    if (lang === "grc" || lang === "eng" || lang === "por") {
      filters.push("e.lang = ?");
      params.push(lang);
    }
    const editionSlug = c.req.query("edition");
    if (editionSlug) {
      filters.push("e.slug = ?");
      params.push(editionSlug);
    }
    if (slug) {
      filters.push("w.slug = ?");
      params.push(slug);
    }
    const where = filters.length ? ` AND ${filters.join(" AND ")}` : "";

    const total = (
      db
        .query(
          `SELECT count(*) AS c FROM block_fts f
             JOIN block b ON b.id = f.rowid
             JOIN edition e ON e.id = b.edition_id
             JOIN section s ON s.id = b.section_id
             JOIN work w ON w.id = s.work_id
            WHERE block_fts MATCH ?${where}`,
        )
        .get(...params) as any
    ).c as number;

    const rows = db
      .query(
        `SELECT w.slug, w.title_pt, s.stephanus, s.id AS section_id, s.seq AS section_seq,
                e.lang, e.slug AS edition, b.speaker, b.plain,
                highlight(block_fts, 0, char(2), char(3)) AS marked
           FROM block_fts f
           JOIN block b ON b.id = f.rowid
           JOIN edition e ON e.id = b.edition_id
           JOIN section s ON s.id = b.section_id
           JOIN work w ON w.id = s.work_id
          WHERE block_fts MATCH ?${where}
          ORDER BY rank, w.seq, s.seq LIMIT ?`,
      )
      .all(...params, limit) as any[];

    const hits: SearchHit[] = rows.map((r) => {
      const { text, ranges } = snippetFrom(r.plain, r.marked, OPEN, CLOSE);
      return {
        workSlug: r.slug,
        workTitle: r.title_pt,
        stephanus: r.stephanus,
        sectionId: r.section_id,
        sectionSeq: r.section_seq,
        edition: r.edition,
        lang: r.lang,
        speaker: r.speaker,
        snippet: text,
        ranges,
      };
    });

    return c.json({ query: raw, total, hits });
  });

  // ----------------------------------------------------------------- anotações

  const ANNOTATION_SELECT = `
    SELECT a.id, a.section_id, a.edition_id, a.anchor_start, a.anchor_end,
           a.quote, a.color, a.note, a.created_at, a.updated_at,
           e.lang, e.slug AS edition, s.stephanus, s.seq AS section_seq,
           w.slug AS work_slug, w.title_pt
      FROM annotation a
      JOIN section s ON s.id = a.section_id
      JOIN edition e ON e.id = a.edition_id
      JOIN work w ON w.id = s.work_id`;

  function toAnnotation(r: any): Annotation & { sectionSeq: number } {
    return {
      id: r.id,
      sectionId: r.section_id,
      editionId: r.edition_id,
      edition: r.edition,
      lang: r.lang,
      stephanus: r.stephanus,
      sectionSeq: r.section_seq,
      workSlug: r.work_slug,
      workTitle: r.title_pt,
      anchorStart: r.anchor_start,
      anchorEnd: r.anchor_end,
      quote: r.quote,
      color: r.color,
      note: r.note,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  api.get("/annotations", (c) => {
    const slug = c.req.query("work");
    const rows = slug
      ? (db.query(`${ANNOTATION_SELECT} WHERE w.slug = ? ORDER BY s.seq, a.anchor_start`).all(slug) as any[])
      : (db.query(`${ANNOTATION_SELECT} ORDER BY a.updated_at DESC`).all() as any[]);
    return c.json({ annotations: rows.map(toAnnotation) });
  });

  api.post("/annotations", async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ error: "corpo inválido" }, 400);

    const { sectionId, editionId, anchorStart, anchorEnd, quote, color, note } = body;
    if (
      typeof sectionId !== "number" || typeof editionId !== "number" ||
      typeof anchorStart !== "number" || typeof anchorEnd !== "number" ||
      typeof quote !== "string" || anchorEnd <= anchorStart
    ) {
      return c.json({ error: "anotação inválida" }, 400);
    }

    const ts = now();
    const row = db
      .query(
        `INSERT INTO annotation (section_id, edition_id, anchor_start, anchor_end,
                                 quote, color, note, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?) RETURNING id`,
      )
      .get(sectionId, editionId, anchorStart, anchorEnd, quote,
           color ?? "yellow", note ?? null, ts, ts) as { id: number };

    const created = db.query(`${ANNOTATION_SELECT} WHERE a.id = ?`).get(row.id) as any;
    return c.json(toAnnotation(created), 201);
  });

  api.patch("/annotations/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ error: "corpo inválido" }, 400);

    const sets: string[] = [];
    const params: any[] = [];
    if (typeof body.color === "string") {
      sets.push("color = ?");
      params.push(body.color);
    }
    if (typeof body.note === "string" || body.note === null) {
      sets.push("note = ?");
      params.push(body.note);
    }
    if (sets.length === 0) return c.json({ error: "nada a atualizar" }, 400);

    sets.push("updated_at = ?");
    params.push(now(), id);
    db.query(`UPDATE annotation SET ${sets.join(", ")} WHERE id = ?`).run(...params);

    const updated = db.query(`${ANNOTATION_SELECT} WHERE a.id = ?`).get(id) as any;
    if (!updated) return c.json({ error: "anotação não encontrada" }, 404);
    return c.json(toAnnotation(updated));
  });

  api.delete("/annotations/:id", (c) => {
    const id = Number(c.req.param("id"));
    db.query(`DELETE FROM annotation WHERE id = ?`).run(id);
    return c.json({ ok: true });
  });

  // ------------------------------------------------------------ estado leitura

  api.put("/reading-state/:slug", async (c) => {
    const workId = requireWork(c.req.param("slug"));
    if (workId === null) return c.json({ error: "obra não encontrada" }, 404);
    const body = await c.req.json().catch(() => ({}));

    const pct = Math.max(0, Math.min(1, Number(body.pct ?? 0) || 0));
    const status = ["unread", "reading", "done"].includes(body.status)
      ? body.status
      : pct >= 0.995 ? "done" : pct > 0 ? "reading" : "unread";

    db.query(
      `INSERT INTO reading_state (work_id, edition_id, last_section_id, pct, status, updated_at)
       VALUES (?,?,?,?,?,?)
       ON CONFLICT(work_id) DO UPDATE SET
         edition_id = excluded.edition_id,
         last_section_id = excluded.last_section_id,
         pct = excluded.pct,
         status = excluded.status,
         updated_at = excluded.updated_at`,
    ).run(
      workId,
      body.editionId ?? null,
      body.lastSectionId ?? null,
      pct,
      status,
      now(),
    );
    return c.json({ ok: true, pct, status });
  });

  return api;
}
