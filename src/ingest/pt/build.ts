/**
 * Ingestão da tradução portuguesa de Carlos Alberto Nunes como terceira edição.
 *
 * Só é possível porque `section` pertence à obra e não à edição: o português
 * entra apontando para as mesmas seções Stephanus que grego e inglês já usam,
 * sem tocar em nada do que existe.
 *
 * O pipeline, em ordem: renderiza as páginas → OCR posicional → descarta as
 * estampas → separa marginália de corpo → reconstrói o texto corrido → detecta
 * onde um diálogo acaba e outro começa → alinha contra a lista verdadeira de
 * seções → grava.
 *
 * Qualidade: a ancoragem vem de OCR de caracteres isolados na margem de um
 * livro digitalizado em 200 dpi bitonal. Onde o marcador é legível, a posição é
 * exata; onde não é, fica interpolada entre os vizinhos e o bloco é marcado com
 * `approx = 1`. Isso é registrado, não escondido.
 */

import { Database } from "bun:sqlite";
import { open, DB_PATH } from "../../db/index.ts";
import { normalize } from "../../db/normalize.ts";
import { ocrDirectory, renderPages } from "./ocr.ts";
import { analyze, isReadable } from "./layout.ts";
import {
  buildStream, findBodyStart, sliceText, snapToSentence, type Stream,
} from "./text.ts";
import { align, type Candidate, type Ref } from "./stephanus.ts";
import { VOLUMES, volumeUrl, type Volume } from "./volumes.ts";

const ROOT = new URL("../../../", import.meta.url).pathname;
const RAW = `${ROOT}data/pt/raw`;
const PAGES = `${ROOT}data/pt/pages`;

const LICENSE =
  "Tradução de Carlos Alberto Nunes (ed. UFPA). Uso pessoal — não redistribuir.";

interface WorkRow {
  id: number;
  slug: string;
  titlePt: string;
  firstPage: number;
  lastPage: number;
  refs: Ref[];
}

function loadWorks(db: Database): Map<string, WorkRow> {
  const works = db
    .query(`SELECT id, slug, title_pt FROM work ORDER BY seq`)
    .all() as any[];
  const out = new Map<string, WorkRow>();
  for (const w of works) {
    const rows = db
      .query(
        `SELECT stephanus, page, letter FROM section WHERE work_id = ? ORDER BY seq`,
      )
      .all(w.id) as any[];
    const refs: Ref[] = rows
      .filter((r) => r.page !== null && r.letter !== null)
      .map((r) => ({ page: r.page, letter: r.letter, stephanus: r.stephanus }));
    if (refs.length === 0) continue;
    out.set(w.slug, {
      id: w.id,
      slug: w.slug,
      titlePt: w.title_pt,
      firstPage: refs[0]!.page,
      lastPage: refs.at(-1)!.page,
      refs,
    });
  }
  return out;
}

interface Segment {
  slug: string;
  from: number;
  to: number;
}

/**
 * Descobre onde cada diálogo começa e termina dentro do volume.
 *
 * Não há tabela de páginas: a fronteira vem da própria numeração Stephanus.
 * Cada diálogo tem sua faixa (a República vai de 327 a 621, o Banquete de 172 a
 * 223), então basta percorrer os marcadores com número e ver a qual faixa cada
 * um pertence. Onde a resposta muda, um diálogo terminou.
 *
 * A vantagem sobre uma tabela fixa é que a numeração Stephanus é intrínseca ao
 * texto — não quebra se a digitalização tiver uma página a mais ou a menos.
 */
function segment(
  cands: Candidate[],
  expects: string[],
  works: Map<string, WorkRow>,
  streamLength: number,
  bodyStart: number,
): Segment[] {
  const pool = expects.map((s) => works.get(s)).filter((w): w is WorkRow => !!w);
  if (pool.length === 0) return [];
  if (pool.length === 1) {
    return [{ slug: pool[0]!.slug, from: bodyStart, to: streamLength }];
  }

  // Cada candidato com número vota na obra cuja faixa Stephanus o contém.
  const votes: Array<{ pos: number; slug: string }> = [];
  for (const c of cands) {
    if (c.page === null) continue;
    const hits = pool.filter((w) => c.page! >= w.firstPage && c.page! <= w.lastPage);
    if (hits.length === 1) votes.push({ pos: c.pos, slug: hits[0]!.slug });
  }
  if (votes.length < 5) return [];

  // Suaviza: uma obra só "assume" após alguns votos seguidos, o que impede que
  // um número mal lido troque de diálogo no meio de uma página.
  const RUN = 4;
  const bounds: Array<{ slug: string; pos: number }> = [];
  for (let i = 0; i + RUN <= votes.length; i++) {
    const window = votes.slice(i, i + RUN);
    const slug = window[0]!.slug;
    if (!window.every((v) => v.slug === slug)) continue;
    if (bounds.at(-1)?.slug === slug) continue;
    bounds.push({ slug, pos: window[0]!.pos });
  }
  if (bounds.length === 0) return [];

  // Mantém a primeira ocorrência de cada obra (um diálogo é contíguo).
  const seen = new Set<string>();
  const ordered = bounds.filter((b) => !seen.has(b.slug) && seen.add(b.slug));

  return ordered.map((b, i) => ({
    slug: b.slug,
    from: i === 0 ? bodyStart : b.pos,
    to: i + 1 < ordered.length ? ordered[i + 1]!.pos : streamLength,
  }));
}

interface Ingested {
  slug: string;
  sections: number;
  anchored: number;
  words: number;
}

function ingestWork(
  db: Database,
  work: WorkRow,
  stream: Stream,
  seg: Segment,
  source: string,
): Ingested | null {
  const cands = stream.candidates.filter((c) => c.pos >= seg.from && c.pos < seg.to);
  if (cands.length < 5) return null;

  // O fim do texto não é o fim do volume: seguem-se colofão, índice e ficha
  // catalográfica. O último marcador da margem baliza melhor onde o diálogo
  // acaba do que o comprimento do fluxo.
  const lastMarker = cands.at(-1)!.pos;
  const perSection = (lastMarker - cands[0]!.pos) / Math.max(1, work.refs.length);
  const end = Math.min(seg.to, Math.round(lastMarker + perSection * 3));

  const anchors = align(work.refs, cands, { start: seg.from, end });
  if (anchors.length === 0) return null;

  const sectionId = new Map<string, number>(
    (
      db.query(`SELECT id, stephanus FROM section WHERE work_id = ?`).all(work.id) as any[]
    ).map((r) => [r.stephanus, r.id]),
  );

  db.query(`DELETE FROM edition WHERE work_id = ? AND lang = 'por'`).run(work.id);
  const editionId = (
    db
      .query(
        `INSERT INTO edition (work_id, lang, label, translator, editor, source, license)
         VALUES (?, 'por', ?, ?, NULL, ?, ?) RETURNING id`,
      )
      .get(
        work.id,
        "Português — Carlos Alberto Nunes",
        "Carlos Alberto Nunes",
        source,
        LICENSE,
      ) as { id: number }
  ).id;

  const insert = db.prepare(
    `INSERT INTO block (section_id, edition_id, seq, speaker, html, plain, search, notes, approx)
     VALUES (?,?,?,NULL,?,?,?,NULL,?)`,
  );

  let written = 0;
  let anchored = 0;
  let words = 0;

  db.transaction(() => {
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i]!;
      const next = anchors[i + 1];
      const rawFrom = Math.max(seg.from, a.pos);
      const rawTo = Math.min(end, next ? next.pos : end);

      // Limite lido fica onde está; limite estimado encosta no fim de frase —
      // mas a janela do encaixe é limitada pelo tamanho do próprio trecho, senão
      // seções curtas teriam as duas pontas puxadas para a mesma quebra e
      // ficariam vazias.
      const room = Math.max(2, Math.floor((rawTo - rawFrom) / 3));
      const from = a.interpolated
        ? snapToSentence(stream, rawFrom, Math.min(25, room))
        : rawFrom;
      const to =
        next && next.interpolated
          ? snapToSentence(stream, rawTo, Math.min(25, room))
          : rawTo;
      if (to <= from) continue;

      const text = sliceText(stream, from, to);
      if (!text.trim()) continue;

      const id = sectionId.get(a.ref.stephanus);
      if (id === undefined) continue;

      const html = text
        .split("\n\n")
        .map((p) => p.replace(/&/g, "&amp;").replace(/</g, "&lt;"))
        .join("</p><p>");

      insert.run(id, editionId, 0, html, text, normalize(text),
        a.interpolated ? 1 : 0);
      written++;
      words += to - from;
      if (!a.interpolated) anchored++;
    }
  })();

  if (written === 0) {
    db.query(`DELETE FROM edition WHERE id = ?`).run(editionId);
    return null;
  }
  return { slug: work.slug, sections: written, anchored, words };
}

async function ensurePdf(v: Volume): Promise<string> {
  const path = `${RAW}/${v.id}.pdf`;
  if (await Bun.file(path).exists()) return path;
  const res = await fetch(volumeUrl(v));
  if (!res.ok) throw new Error(`${v.id}: HTTP ${res.status}`);
  await Bun.write(path, await res.arrayBuffer());
  return path;
}

export async function buildPortuguese(only?: string[]): Promise<void> {
  const db = await open(DB_PATH);
  const works = loadWorks(db);
  const results: Ingested[] = [];
  const skipped: string[] = [];

  for (const v of VOLUMES) {
    if (only && !only.includes(v.id)) continue;
    console.log(`\n── volume ${v.id}`);

    const pdf = await ensurePdf(v);
    const dir = `${PAGES}/${v.id}`;
    await renderPages(pdf, dir);

    let lastLog = 0;
    const pages = await ocrDirectory(dir, 11, (d, t) => {
      if (d - lastLog >= 100 || d === t) {
        lastLog = d;
        console.log(`   OCR ${d}/${t}`);
      }
    });

    const readable = pages.filter(isReadable);
    const stream = buildStream(readable.map(analyze));
    const bodyStart = findBodyStart(stream);
    const segments = segment(
      stream.candidates, v.expects, works, stream.words.length, bodyStart,
    );

    console.log(
      `   ${readable.length}/${pages.length} páginas legíveis · ` +
      `${stream.words.length} palavras (corpo a partir de ${bodyStart}) · ` +
      `${stream.candidates.length} marcadores · ` +
      `${segments.length} diálogo(s) detectado(s)`,
    );

    for (const seg of segments) {
      const work = works.get(seg.slug);
      if (!work) continue;
      const res = ingestWork(db, work, stream, seg, `${v.file} (Internet Archive)`);
      if (res) {
        results.push(res);
        const pct = ((100 * res.anchored) / res.sections).toFixed(0);
        console.log(
          `   ✓ ${work.titlePt.padEnd(22)} ${String(res.sections).padStart(5)} seções · ` +
          `${pct}% ancoradas · ${res.words} palavras`,
        );
      } else {
        skipped.push(seg.slug);
        console.log(`   ✗ ${seg.slug}: alinhamento insuficiente, não ingerido`);
      }
    }
    for (const want of v.expects) {
      if (!segments.some((s) => s.slug === want) && !skipped.includes(want)) {
        skipped.push(want);
      }
    }
  }

  db.exec("INSERT INTO block_fts(block_fts) VALUES('optimize')");

  const totalSections = results.reduce((n, r) => n + r.sections, 0);
  const totalAnchored = results.reduce((n, r) => n + r.anchored, 0);
  console.log(
    `\n${results.length} diálogos em português · ${totalSections} seções · ` +
    `${totalSections ? ((100 * totalAnchored) / totalSections).toFixed(1) : 0}% com âncora lida`,
  );
  if (skipped.length) {
    console.log(`não ingeridos: ${[...new Set(skipped)].join(", ")}`);
  }
  db.close();
}

if (import.meta.main) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  await buildPortuguese(only.length ? only : undefined);
}
