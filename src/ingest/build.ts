/**
 * Constrói data/platao.db a partir do TEI em cache.
 *
 * A espinha de seções de uma obra é a UNIÃO ordenada das referências Stephanus
 * de todas as suas edições, não a interseção nem a de uma edição escolhida.
 *
 * Isso não é preciosismo. O TEI inglês do Perseus tem lacunas reais — o Íon pula
 * de 539c para 539e, e o mesmo ocorre no Banquete (181b), Protágoras (332c) e
 * Hípias Maior (302d). Usar o inglês como espinha perderia texto grego; abortar
 * na divergência custaria quatro diálogos. A união preserva tudo e deixa
 * explícito qual edição não cobre qual seção.
 */

import { unlink } from "node:fs/promises";
import { open, DB_PATH } from "../db/index.ts";
import { normalize } from "../db/normalize.ts";
import { fetchEdition, type Lang } from "./fetch.ts";
import { parseTei, type ParsedWork } from "./tei.ts";
import { WORKS, type WorkDef } from "./works.ts";
import { renderCover } from "./covers.ts";

const LICENSE =
  "Perseus Digital Library, Tufts University — CC BY-SA 3.0";

const EDITION_LABEL: Record<Lang, (w: ParsedWork) => string> = {
  grc: (w) => `Grego${w.editor ? ` — ${w.editor}` : ""}`,
  eng: (w) => `Inglês${w.translator ? ` — ${w.translator}` : ""}`,
};

/**
 * União de duas sequências ordenadas preservando a ordem de ambas.
 *
 * Avança pelas duas listas em paralelo; quando divergem, emite primeiro o
 * elemento cuja contraparte aparece mais adiante na outra lista (ou que não
 * aparece de todo). Preserva a ordem de documento sem supor que as referências
 * sejam numericamente ordenáveis — o que importa para obras cuja numeração não
 * é estritamente crescente.
 */
export function orderedUnion(a: string[], b: string[]): string[] {
  const posB = new Map(b.map((r, i) => [r, i]));
  const posA = new Map(a.map((r, i) => [r, i]));
  const out: string[] = [];
  const seen = new Set<string>();
  let i = 0;
  let j = 0;

  const push = (r: string) => {
    if (!seen.has(r)) {
      seen.add(r);
      out.push(r);
    }
  };

  while (i < a.length && j < b.length) {
    const x = a[i]!;
    const y = b[j]!;
    if (x === y) {
      push(x);
      i++;
      j++;
    } else if (!posB.has(x)) {
      push(x); // só existe em A
      i++;
    } else if (!posA.has(y)) {
      push(y); // só existe em B
      j++;
    } else {
      // Ambos existem nas duas listas mas em ordem diferente: segue A.
      push(x);
      i++;
    }
  }
  while (i < a.length) push(a[i++]!);
  while (j < b.length) push(b[j++]!);
  return out;
}

function splitStephanus(ref: string) {
  const m = /^(\d+)\s*([a-e])?$/i.exec(ref.trim());
  return m?.[1]
    ? { page: Number(m[1]), letter: m[2]?.toLowerCase() ?? null }
    : { page: null, letter: null };
}

interface Loaded {
  lang: Lang;
  parsed: ParsedWork;
  source: string;
}

async function loadWork(def: WorkDef): Promise<Loaded[]> {
  const out: Loaded[] = [];
  for (const lang of ["grc", "eng"] as const) {
    const fetched = await fetchEdition(def.tlg, lang);
    if (!fetched) {
      console.warn(`  ! ${def.slug}: edição ${lang} indisponível`);
      continue;
    }
    out.push({ lang, parsed: parseTei(fetched.xml), source: fetched.filename });
  }
  return out;
}

export async function build(): Promise<void> {
  // Recomeça do zero — a ingestão é reproduzível. Precisa remover os sidecars
  // do WAL junto: truncar só o arquivo principal deixaria um -wal órfão
  // referenciando tabelas que deixaram de existir.
  for (const suffix of ["", "-wal", "-shm"]) {
    await unlink(`${DB_PATH}${suffix}`).catch(() => {});
  }
  const db = await open(DB_PATH);

  const insWork = db.prepare(`
    INSERT INTO work (tlg, slug, title_grc, title_en, title_pt, tetralogy,
                      authenticity, seq, section_count, stephanus_first, stephanus_last)
    VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id`);
  const insEdition = db.prepare(`
    INSERT INTO edition (work_id, slug, lang, label, translator, editor, source, license, seq)
    VALUES (?,?,?,?,?,?,?,?,?) RETURNING id`);
  const insSection = db.prepare(`
    INSERT INTO section (work_id, stephanus, page, letter, part, seq)
    VALUES (?,?,?,?,?,?) RETURNING id`);
  const insBlock = db.prepare(`
    INSERT INTO block (section_id, edition_id, seq, speaker, html, plain, search, notes)
    VALUES (?,?,?,?,?,?,?,?)`);

  const gaps: string[] = [];
  let totalSections = 0;
  let totalBlocks = 0;

  for (const [i, def] of WORKS.entries()) {
    const editions = await loadWork(def);
    if (editions.length === 0) {
      console.warn(`  ! ${def.slug}: nenhuma edição, obra pulada`);
      continue;
    }

    // --- Espinha: união ordenada das referências de todas as edições ---
    const refLists = editions.map((e) => {
      const seen = new Set<string>();
      const refs: string[] = [];
      for (const b of e.parsed.blocks) {
        if (b.stephanus && !seen.has(b.stephanus)) {
          seen.add(b.stephanus);
          refs.push(b.stephanus);
        }
      }
      return refs;
    });
    const spine = refLists.reduce(orderedUnion);

    // Divisão estrutural (livro/carta) vem da primeira edição que a declarar.
    const partOf = new Map<string, string>();
    for (const e of editions) {
      for (const b of e.parsed.blocks) {
        if (b.stephanus && b.part && !partOf.has(b.stephanus)) {
          partOf.set(b.stephanus, b.part);
        }
      }
    }

    const workId = insWork.get(
      def.tlg, def.slug, def.titleGrc, def.titleEn, def.titlePt,
      def.tetralogy, def.authenticity, i,
      spine.length, spine[0] ?? null, spine.at(-1) ?? null,
    ) as { id: number };

    const sectionId = new Map<string, number>();
    db.transaction(() => {
      for (const [s, ref] of spine.entries()) {
        const { page, letter } = splitStephanus(ref);
        const row = insSection.get(
          workId.id, ref, page, letter, partOf.get(ref) ?? null, s,
        ) as { id: number };
        sectionId.set(ref, row.id);
      }
    })();

    for (const ed of editions) {
      // O slug identifica a edição, não o idioma: é o que permite mais de uma
      // tradução na mesma língua.
      const slug = ed.lang === "grc" ? "burnet" : "loeb";
      const editionId = (insEdition.get(
        workId.id, slug, ed.lang, EDITION_LABEL[ed.lang](ed.parsed),
        ed.parsed.translator, ed.parsed.editor, ed.source, LICENSE,
        ed.lang === "grc" ? 0 : 1,
      ) as { id: number }).id;

      db.transaction(() => {
        for (const b of ed.parsed.blocks) {
          if (!b.stephanus) continue; // preâmbulo antes do primeiro marcador
          const sid = sectionId.get(b.stephanus);
          if (sid === undefined) continue;
          const search = normalize(b.plain);
          if (search.length !== b.plain.length) {
            throw new Error(
              `normalize() alterou o comprimento em ${def.slug} ${b.stephanus}: ` +
              `${b.plain.length} → ${search.length}. Os offsets de busca deixariam de casar.`,
            );
          }
          insBlock.run(
            sid, editionId, b.seq, b.speaker || null, b.html, b.plain, search,
            b.notes.length ? JSON.stringify(b.notes) : null,
          );
          totalBlocks++;
        }
      })();

      // Registra as seções que esta edição não cobre.
      const covered = new Set(ed.parsed.blocks.map((b) => b.stephanus));
      const missing = spine.filter((r) => !covered.has(r));
      if (missing.length) {
        gaps.push(`${def.slug} [${ed.lang}] sem: ${missing.join(", ")}`);
      }
    }

    totalSections += spine.length;
    await Bun.write(
      new URL(`../../web/public/covers/${def.slug}.svg`, import.meta.url).pathname,
      renderCover(def),
    );

    console.log(
      `  ${String(i + 1).padStart(2)}. ${def.slug.padEnd(15)} ` +
      `${String(spine.length).padStart(5)} seções  ` +
      `${editions.map((e) => e.lang).join("+")}`,
    );
  }

  db.exec("INSERT INTO block_fts(block_fts) VALUES('optimize')");
  db.exec("PRAGMA optimize");

  console.log(`\n${WORKS.length} obras · ${totalSections} seções · ${totalBlocks} blocos`);
  if (gaps.length) {
    console.log(`\nLacunas na fonte (${gaps.length}) — a seção existe na espinha, a edição não a cobre:`);
    for (const g of gaps) console.log(`  · ${g}`);
  }
  db.close();
  console.log(`\nBanco: ${DB_PATH}`);
}

if (import.meta.main) {
  console.log("Construindo o banco…\n");
  await build();
}
