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
import { findTitlePages } from "./titlepage.ts";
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
  /** Início exato, quando a folha de rosto do diálogo foi encontrada. */
  titleStarts: Map<string, number>,
): Segment[] {
  const pool = expects.map((s) => works.get(s)).filter((w): w is WorkRow => !!w);
  if (pool.length === 0) return [];
  if (pool.length === 1) {
    const only = pool[0]!.slug;
    return [{ slug: only, from: titleStarts.get(only) ?? bodyStart, to: streamLength }];
  }

  // Cada marcador com número vota nas obras cuja faixa Stephanus o contém.
  //
  // Um voto ambíguo — quando duas faixas se encaixam, como a do Eutidemo
  // (271–307) que engole a do Hípias Maior (281–304) — vale menos, mas não é
  // descartado: descartá-lo apagaria a obra interna, que não tem nenhuma página
  // exclusivamente sua. O peso é dividido entre as candidatas, de modo que quem
  // tem páginas próprias se firma primeiro e a ambiguidade se resolve pela
  // massa de votos, não por regra arbitrária.
  const votes: Array<{ pos: number; slug: string; weight: number }> = [];
  for (const c of cands) {
    if (c.page === null) continue;
    const hits = pool.filter((w) => c.page! >= w.firstPage && c.page! <= w.lastPage);
    if (hits.length === 0 || hits.length > 3) continue;
    for (const w of hits) {
      votes.push({ pos: c.pos, slug: w.slug, weight: 1 / hits.length });
    }
  }
  if (votes.length < 5) return [];

  const byWork = new Map<string, Array<{ pos: number; weight: number }>>();
  for (const v of votes) {
    const list = byWork.get(v.slug) ?? [];
    list.push({ pos: v.pos, weight: v.weight });
    byWork.set(v.slug, list);
  }

  const BIN = 1500;

  /**
   * Centro de massa dos votos de uma obra dentro do volume.
   *
   * Antes calculávamos a extensão de cada obra, e as extensões se sobrepunham —
   * o intervalo do Timeu cobria o do Crítias, e o ponto médio entre elas saía
   * invertido, com `to` menor que `from`, o que fazia o Crítias sumir. A posição
   * é a única grandeza que o voto estima bem; a extensão vem do tamanho
   * conhecido da obra, que não depende de OCR nenhum.
   */
  function peakOf(
    vs: Array<{ pos: number; weight: number }>,
    taken: Array<{ from: number; to: number }>,
    minStrength = 3,
  ): { pos: number; strength: number } | null {
    const hist = new Map<number, number>();
    let strength = 0;
    for (const v of vs) {
      if (taken.some((t) => v.pos >= t.from && v.pos < t.to)) continue;
      const b = Math.floor(v.pos / BIN);
      hist.set(b, (hist.get(b) ?? 0) + v.weight);
      strength += v.weight;
    }
    if (strength < minStrength) return null;

    // Pico suavizado por três faixas: um único voto isolado não desloca a obra.
    let peak = 0;
    let best = -1;
    for (const b of hist.keys()) {
      const w =
        (hist.get(b - 1) ?? 0) * 0.5 + (hist.get(b) ?? 0) + (hist.get(b + 1) ?? 0) * 0.5;
      if (w > best) {
        best = w;
        peak = b;
      }
    }
    return { pos: peak * BIN + BIN / 2, strength };
  }

  // Duas passagens. Primeiro as obras com prova exclusiva — páginas que só a
  // faixa delas contém. Depois as que não têm nenhuma, buscando apenas fora do
  // que já foi reivindicado.
  //
  // Sem isso o Hípias Maior (281–304) some: sua faixa está inteiramente dentro
  // da do Eutidemo (271–307), então toda página sua é ambígua e os dois
  // disputavam o mesmo trecho. O Eutidemo se firma pelas páginas 271–280 e
  // 305–307, que são só dele, e o Hípias fica com o que sobra.
  const peaks: Array<{ slug: string; pos: number; size: number; exact: boolean }> = [];
  const claimed: Array<{ from: number; to: number }> = [];
  const resolved = new Set<string>();

  const sizeOf = (slug: string) => works.get(slug)!.refs.length;

  // A folha de rosto vale mais que qualquer estimativa: ela diz exatamente onde
  // o diálogo começa, em vez de inferir pela distribuição dos marcadores.
  for (const w of pool) {
    const at = titleStarts.get(w.slug);
    if (at !== undefined) {
      peaks.push({ slug: w.slug, pos: at, size: w.refs.length, exact: true });
      resolved.add(w.slug);
    }
  }

  for (const [slug, vs] of byWork) {
    if (resolved.has(slug)) continue;
    const p = peakOf(vs.filter((v) => v.weight === 1), []);
    if (p) {
      peaks.push({ slug, pos: p.pos, size: sizeOf(slug), exact: false });
      resolved.add(slug);
    }
  }
  // Marca o entorno de cada obra já situada, para a última passagem procurar o
  // restante longe dali.
  const totalSize = pool.reduce((n, w) => n + w.refs.length, 0);
  const wordsPerSection = (streamLength - bodyStart) / Math.max(1, totalSize);
  for (const p of peaks) {
    const half = (p.size * wordsPerSection) / 2;
    claimed.push({ from: p.pos - half, to: p.pos + half });
  }
  for (const [slug, vs] of byWork) {
    if (resolved.has(slug)) continue;
    // Uma obra pequena de faixa encaixada nunca recebe voto inteiro: o Hiparco
    // (37 seções, 225–232) está todo dentro do Sofista (216–268), então cada
    // voto seu vale meio. Exigir força 3 o eliminava.
    const p = peakOf(vs, claimed, Math.max(1.5, Math.min(3, sizeOf(slug) / 20)));
    if (p) peaks.push({ slug, pos: p.pos, size: sizeOf(slug), exact: false });
  }
  if (peaks.length === 0) return [];

  peaks.sort((a, b) => a.pos - b.pos);

  // Fronteiras.
  //
  // A folha de rosto dá o INÍCIO da obra; o pico dos votos dá o CENTRO dela.
  // Repartir proporcionalmente entre as duas, como se fossem a mesma grandeza,
  // produzia cortes errados: no volume I-II o Eutífron tem folha de rosto e o
  // Íon não, e o corte entre eles caía no meio do Eutífron — suas seções de 12a
  // em diante ficavam espremidas em sobras de vinte caracteres.
  //
  // A correção é converter tudo a início antes de cortar, descontando meia obra
  // de quem só tem o centro, e usar como fronteira o fim esperado da obra
  // anterior conciliado com o início estimado da seguinte.
  const startOf = (p: { pos: number; size: number; exact: boolean }) =>
    p.exact ? p.pos : p.pos - (p.size * wordsPerSection) / 2;

  peaks.sort((a, b) => startOf(a) - startOf(b));

  const cuts: number[] = [peaks[0]!.exact ? peaks[0]!.pos : bodyStart];
  for (let i = 1; i < peaks.length; i++) {
    const prev = peaks[i - 1]!;
    const cur = peaks[i]!;
    const raw = cur.exact
      ? cur.pos
      : (cuts[i - 1]! + prev.size * wordsPerSection + startOf(cur)) / 2;
    cuts.push(Math.max(cuts[i - 1]! + 1, Math.min(Math.round(raw), streamLength - 1)));
  }
  // O fim do último não é o fim do volume: seguem-se colofão, índice e ficha
  // catalográfica. Limita-se pelo tamanho esperado da obra, com folga.
  const last = peaks.at(-1)!;
  const lastEnd = Math.min(
    streamLength,
    Math.round(cuts.at(-1)! + last.size * wordsPerSection * 1.4),
  );
  cuts.push(Math.max(cuts.at(-1)! + 1, lastEnd));

  // Folga só no fim, nunca no começo.
  //
  // O corte proporcional acerta a ordem e a escala, mas não a fronteira exata, e
  // um trecho apertado deixa as últimas seções da obra sem texto. Estender as
  // duas pontas resolvia isso e criava defeito pior: cada diálogo passava a
  // começar dentro do anterior, e o Fédon 57a exibia o fim do Banquete. Como a
  // abertura de um diálogo é o que mais se nota, a assimetria é deliberada —
  // sobra no fim é absorvida pelo alinhamento, falta no começo aparece.
  const TAIL_SLACK = 0.18;
  return peaks.map((p, i) => {
    const from = cuts[i]!;
    const to = cuts[i + 1]!;
    // Sem folga quando o diálogo seguinte tem folha de rosto: a fronteira ali é
    // conhecida, e invadi-la só traria o começo do próximo para o fim deste.
    const nextExact = peaks[i + 1]?.exact ?? false;
    const slack = nextExact ? 0 : Math.round((to - from) * TAIL_SLACK);
    return { slug: p.slug, from, to: Math.min(streamLength, to + slack) };
  });
}

interface Ingested {
  slug: string;
  sections: number;
  anchored: number;
  words: number;
  /** Última posição do fluxo efetivamente usada, para o diálogo seguinte. */
  endedAt: number;
}

function ingestWork(
  db: Database,
  work: WorkRow,
  stream: Stream,
  seg: Segment,
  source: string,
  /** Onde o diálogo anterior terminou: este não pode começar antes disso. */
  minFrom: number,
): Ingested | null {
  const from = Math.max(seg.from, minFrom);

  // Descarta marcadores cuja página está fora da faixa Stephanus da obra.
  //
  // Um trecho pode conter o diálogo seguinte, quando a folha de rosto dele não
  // foi encontrada — no volume I-II o Íon (530–542) cai dentro do trecho do
  // Eutífron (2–16). Sem este filtro, as páginas do Íon entravam no alinhamento
  // do Eutífron: as letras soltas casavam com referências avançadas e puxavam o
  // ponteiro adiante, de modo que 12a–15a ficavam com sobras de vinte
  // caracteres e o verso citado em 12a reaparecia rotulado como 15a.
  const inRange = (c: Candidate) =>
    c.page === null || (c.page >= work.firstPage && c.page <= work.lastPage);

  // Olha um pouco além do fim estimado do trecho.
  //
  // A fronteira é estimada, mas o marcador é evidência: um marcador cuja página
  // cai na faixa desta obra pertence a ela, mesmo alguns milhares de palavras
  // depois do corte. Sem essa folga, o último marcador do Eutífron (a página
  // 16, em 68674) ficava fora do trecho, o `end` encolhia junto e as três
  // últimas seções saíam vazias — embora o texto estivesse ali.
  const lookahead = Math.round((seg.to - from) * 0.3);
  const cands = stream.candidates.filter(
    (c) => c.pos >= from && c.pos < seg.to + lookahead && inRange(c),
  );
  if (cands.length < 5) return null;

  // O fim vem do último marcador COM número dentro da faixa: uma letra solta
  // pode pertencer ao diálogo seguinte e esticaria o trecho sobre ele.
  const numbered = cands.filter((c) => c.page !== null);
  const lastMarker = (numbered.at(-1) ?? cands.at(-1)!).pos;
  const firstMarker = (numbered[0] ?? cands[0]!).pos;
  const perSection = (lastMarker - firstMarker) / Math.max(1, work.refs.length);
  // O fim é o do último marcador desta obra, não o corte estimado — mas nunca
  // além do início da obra seguinte quando esse é conhecido.
  const end = Math.min(
    seg.to + lookahead,
    Math.round(lastMarker + perSection * 3),
  );

  const anchors = align(work.refs, cands, { start: from, end });
  if (anchors.length === 0) return null;

  const sectionId = new Map<string, number>(
    (
      db.query(`SELECT id, stephanus FROM section WHERE work_id = ?`).all(work.id) as any[]
    ).map((r) => [r.stephanus, r.id]),
  );

  db.query(`DELETE FROM edition WHERE work_id = ? AND slug = 'nunes'`).run(work.id);
  const editionId = (
    db
      .query(
        `INSERT INTO edition (work_id, slug, lang, label, translator, editor,
                              source, license, seq)
         VALUES (?, 'nunes', 'por', ?, ?, NULL, ?, ?, 2) RETURNING id`,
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
  let lastPos = from;

  // Só emite entre a primeira e a última âncora efetivamente lidas, com folga
  // curta.
  //
  // Fora desse intervalo a posição não é aproximada — é desconhecida. As
  // fronteiras entre diálogos são estimadas, e quando erram para trás as
  // primeiras seções recebem o fim do diálogo anterior: o Críton 43a exibia o
  // fim da Apologia, e o Fédon 57a o fim do Banquete. Uma referência Stephanus
  // apontando para o texto errado é pior que uma lacuna declarada, porque a
  // lacuna o leitor vê e o erro ele não.
  const SLACK = 3;
  const realIdx = anchors
    .map((a, i) => (a.interpolated ? -1 : i))
    .filter((i) => i >= 0);
  const lowIdx = realIdx.length ? Math.max(0, realIdx[0]! - SLACK) : 0;
  const highIdx = realIdx.length
    ? Math.min(anchors.length - 1, realIdx.at(-1)! + SLACK)
    : anchors.length - 1;

  db.transaction(() => {
    for (let i = lowIdx; i <= highIdx; i++) {
      const a = anchors[i]!;
      const next = anchors[i + 1];
      const rawFrom = Math.max(from, a.pos);
      const rawTo = Math.min(end, next ? next.pos : end);

      // Limite lido fica onde está; limite estimado encosta no fim de frase —
      // mas a janela do encaixe é limitada pelo tamanho do próprio trecho, senão
      // seções curtas teriam as duas pontas puxadas para a mesma quebra e
      // ficariam vazias.
      const room = Math.max(2, Math.floor((rawTo - rawFrom) / 3));
      const start = a.interpolated
        ? snapToSentence(stream, rawFrom, Math.min(25, room))
        : rawFrom;
      const to =
        next && next.interpolated
          ? snapToSentence(stream, rawTo, Math.min(25, room))
          : rawTo;
      if (to <= start) continue;

      const text = sliceText(stream, start, to);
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
      words += to - start;
      lastPos = Math.max(lastPos, to);
      if (!a.interpolated) anchored++;
    }
  })();

  if (written === 0) {
    db.query(`DELETE FROM edition WHERE id = ?`).run(editionId);
    return null;
  }
  return { slug: work.slug, sections: written, anchored, words, endedAt: lastPos };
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
    // Só os marcadores do corpo do livro. Passar todos deixava a introdução
    // crítica votar, e o agrupamento denso de uma obra acabava no aparato em
    // vez do texto — foi assim que o Filebo se reduziu a cinco seções.
    const titleStarts = new Map(
      findTitlePages(
        pages,
        stream,
        v.expects
          .map((slug) => works.get(slug))
          .filter((w): w is WorkRow => !!w)
          .map((w) => ({ slug: w.slug, titlePt: w.titlePt })),
      ).map((t) => [t.slug, t.startsAt]),
    );

    const segments = segment(
      stream.candidates.filter((c) => c.pos >= bodyStart),
      v.expects, works, stream.words.length, bodyStart, titleStarts,
    );

    console.log(
      `   ${readable.length}/${pages.length} páginas legíveis · ` +
      `${stream.words.length} palavras (corpo a partir de ${bodyStart}) · ` +
      `${stream.candidates.length} marcadores · ` +
      `${titleStarts.size} folha(s) de rosto · ` +
      `${segments.length} diálogo(s) detectado(s)`,
    );

    // Tentou-se encadear — obrigar cada diálogo a começar onde o anterior
    // terminou — para corrigir aberturas que caem no diálogo anterior. Piorou:
    // o fim de um trecho já traz a folga de cauda, que invade o seguinte, e o
    // Banquete perdia a primeira metade. A cobertura caía de 95,9% para 93,7%.
    for (const seg of [...segments].sort((a, b) => a.from - b.from)) {
      const work = works.get(seg.slug);
      if (!work) continue;
      const res = ingestWork(db, work, stream, seg, `${v.file} (Internet Archive)`, 0);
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
  // O relatório sai do banco, não do acumulado por volume: uma obra listada em
  // dois volumes aparecia como ausente só por não ter sido achada num deles.
  const missing = db
    .query(
      `SELECT title_pt FROM work
        WHERE id NOT IN (SELECT work_id FROM edition WHERE slug = 'nunes')
        ORDER BY seq`,
    )
    .all() as Array<{ title_pt: string }>;
  console.log(
    missing.length
      ? `sem português: ${missing.map((m) => m.title_pt).join(", ")}`
      : "todas as 36 obras têm português",
  );
  db.close();
}

if (import.meta.main) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  await buildPortuguese(only.length ? only : undefined);
}
