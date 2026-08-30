/**
 * Ingere as traduções geradas por modelo de linguagem.
 *
 * Entram como edição própria, com `slug` distinto e `generated = 1`. A marca
 * fica no dado e não apenas na etiqueta da interface: quem consultar o banco
 * direto vê que aquele texto não é de tradutor humano.
 *
 * Ao contrário do português do Nunes, aqui não há OCR nem alinhamento a
 * estimar. A tradução é escrita seção a seção contra a referência Stephanus que
 * já está no banco, de modo que toda seção fica ancorada com exatidão e nenhum
 * bloco precisa de `approx`.
 */

import { open, DB_PATH } from "../../db/index.ts";
import { normalize } from "../../db/normalize.ts";
import { EUTIFRON } from "./eutifron.ts";

const LICENSE =
  "Tradução gerada por modelo de linguagem (Claude, Opus 5) a partir do grego " +
  "de Burnet, com a tradução Loeb como apoio. Não é tradução de helenista.";

interface Translation {
  workSlug: string;
  label: string;
  translator: string;
  source: string;
  sections: Record<string, string>;
}

const TRANSLATIONS: Translation[] = [
  {
    workSlug: "eutifron",
    label: "Português — tradução por IA",
    translator: "Claude (Opus 5)",
    source: "Do grego de Burnet, com a Loeb de Fowler como apoio",
    sections: EUTIFRON,
  },
];

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export async function buildGenerated(): Promise<void> {
  const db = await open(DB_PATH);

  for (const t of TRANSLATIONS) {
    const work = db
      .query(`SELECT id, title_pt FROM work WHERE slug = ?`)
      .get(t.workSlug) as { id: number; title_pt: string } | null;
    if (!work) {
      console.warn(`  ! obra ${t.workSlug} não encontrada`);
      continue;
    }

    const sections = db
      .query(`SELECT id, stephanus FROM section WHERE work_id = ? ORDER BY seq`)
      .all(work.id) as Array<{ id: number; stephanus: string }>;

    // A tradução tem de cobrir exatamente as seções da obra. Divergência aqui
    // significa que a lista de referência mudou desde que o texto foi escrito,
    // e ingerir assim mesmo desalinharia as colunas em silêncio.
    const missing = sections.filter((s) => !t.sections[s.stephanus]);
    const extra = Object.keys(t.sections).filter(
      (ref) => !sections.some((s) => s.stephanus === ref),
    );
    if (missing.length || extra.length) {
      throw new Error(
        `${t.workSlug}: tradução não casa com a obra — ` +
        `faltam ${missing.length} (${missing.slice(0, 5).map((s) => s.stephanus).join(", ")}), ` +
        `sobram ${extra.length} (${extra.slice(0, 5).join(", ")})`,
      );
    }

    db.query(`DELETE FROM edition WHERE work_id = ? AND slug = 'ia'`).run(work.id);
    const editionId = (
      db
        .query(
          `INSERT INTO edition (work_id, slug, lang, label, translator, editor,
                                source, license, generated, seq)
           VALUES (?, 'ia', 'por', ?, ?, NULL, ?, ?, 1, 3) RETURNING id`,
        )
        .get(work.id, t.label, t.translator, t.source, LICENSE) as { id: number }
    ).id;

    const insert = db.prepare(
      `INSERT INTO block (section_id, edition_id, seq, speaker, html, plain, search, notes, approx)
       VALUES (?,?,0,NULL,?,?,?,NULL,0)`,
    );

    let chars = 0;
    db.transaction(() => {
      for (const s of sections) {
        const text = t.sections[s.stephanus]!.trim();
        const html = text
          .split(/\n{2,}/)
          .map((p) => escapeHtml(p.replace(/\s+/g, " ").trim()))
          .filter(Boolean)
          .join("</p><p>");
        insert.run(s.id, editionId, html, text, normalize(text));
        chars += text.length;
      }
    })();

    console.log(
      `  ✓ ${work.title_pt.padEnd(20)} ${sections.length} seções · ` +
      `~${Math.round(chars / 5.5)} palavras · ${t.translator}`,
    );
  }

  db.exec("INSERT INTO block_fts(block_fts) VALUES('optimize')");
  db.close();
}

if (import.meta.main) {
  console.log("Ingerindo traduções geradas…\n");
  await buildGenerated();
}
