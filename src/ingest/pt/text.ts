/**
 * Reconstrução do texto corrido a partir das linhas OCRadas.
 *
 * Três problemas precisam ser desfeitos para o texto voltar a ser legível:
 * cabeçalhos correntes que se repetem a cada página, palavras partidas por
 * hífen no fim da linha, e a perda dos limites de parágrafo — que na página
 * impressa são marcados só pelo recuo da primeira linha.
 */

import type { PageLayout, Line } from "./layout.ts";
import { parseMarker, type Candidate } from "./stephanus.ts";

export interface Stream {
  /** Palavras do corpo, em ordem de leitura. */
  words: string[];
  /** Índice da primeira palavra de cada página, em ordem de documento. */
  pageStarts: Array<{ page: number; index: number }>;
  /** Índices de palavra que iniciam parágrafo. */
  paragraphs: Set<number>;
  /** Marcadores lidos da margem, posicionados no fluxo. */
  candidates: Candidate[];
}

/** Linhas que se repetem em toda página e não pertencem ao texto. */
const RUNNING_HEAD = [
  /^\d{1,4}\s*$/,
  /^\d{0,4}\s*Plat[ãa]o\b/i,
  /\bPlat[ãa]o\s*[-–—]\s*A\s*Rep/i,
  // O algarismo romano do livro sai com erro de OCR — "Livro VIT" por "Livro
  // VII" —, então a classe aceita as letras que o tesseract confunde com I e V.
  /^[^\p{L}]{0,3}Livro\s+[IVXLCTJ1lí|]{1,7}[.,]?\s*\d{0,4}$/iu,
  /^[IVXLC]+\s*[-–—]?\s*$/,
];

/** Padrões que denunciam cabeçalho mesmo cercados de ruído de OCR. */
const RUNNING_HEAD_LOOSE = [
  /\bLivro\s+[IVXLCTJ1lí|]{1,7}\b/i,
  /\bPlat[ãa]o\s*[-–—]\s*\p{Lu}/u,
];

function isRunningHead(line: Line, pageWidth: number): boolean {
  const t = line.text.trim();
  if (!t) return true;
  // Cabeçalho é curto: uma linha de texto real ocupa a largura da coluna.
  if (line.x1 - line.x0 > pageWidth * 0.5) return false;
  if (RUNNING_HEAD.some((re) => re.test(t))) return true;
  // O cabeçalho raramente sai limpo — vem cercado de manchas lidas como letra,
  // do tipo "à Livro VIT À Sida". Ancorar a expressão no início da linha
  // deixaria esses casos passarem, então aqui basta conter o padrão.
  return RUNNING_HEAD_LOOSE.some((re) => re.test(t));
}

/** Junta palavra partida por hífen no fim da linha. */
function dehyphenate(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const next = words[i + 1];
    if (next && /[\p{L}]-$/u.test(w) && /^[\p{Ll}]/u.test(next)) {
      out.push(w.slice(0, -1) + next);
      i++;
    } else {
      out.push(w);
    }
  }
  return out;
}

/** Corrige artefatos frequentes do OCR neste corpo. */
function cleanWord(w: string): string {
  return w
    .replace(/^[|¦!]+|[|¦]+$/g, "")
    .replace(/^€$/, "e")
    .replace(/­/g, "");
}

/** Palavras curtas legítimas do português, que não devem cair no filtro de ruído. */
const SHORT_OK = new Set([
  "a", "à", "á", "ah", "ao", "as", "às", "aí", "e", "é", "em", "eu", "ei",
  "o", "ó", "os", "ou", "de", "do", "da", "das", "dos", "no", "na", "se",
  "me", "te", "lhe", "um", "uns", "já", "há", "lá", "cá", "só", "às", "tu",
  "ir", "vi", "vá", "dê", "pó", "pé", "só", "mé", "ré", "si", "os",
]);

const REAL_PUNCT = /^[.,;:!?—–…"'«»()\[\]]+$/;

/**
 * Descarta manchas do scan que o OCR leu como caractere.
 *
 * A confiança separa isso muito bem: o corpo tem mediana 95, enquanto a sujeira
 * aparece entre 0 e 40 (`j:0`, `NK:0`, `“:0`). O filtro só age sobre tokens
 * curtos, porque palavra longa com confiança baixa costuma ser palavra real mal
 * lida — que vale mais preservar do que descartar.
 */
function isNoise(text: string, conf: number): boolean {
  if (!text) return true;
  if (text.length > 2) return false;
  const low = text.toLowerCase();
  if (SHORT_OK.has(low)) return false;
  if (REAL_PUNCT.test(text)) return conf < 25;
  return conf < 60;
}

/**
 * Faixa de páginas Stephanus válida para o que está sendo processado.
 * Serve de filtro: num volume que vai de 327 a 621, um candidato lido como
 * "505" pode ser real, mas "55" e "75" são impossíveis e só envenenariam o
 * alinhamento.
 */
export interface PageRange {
  min: number;
  max: number;
}

export function buildStream(layouts: PageLayout[], range?: PageRange): Stream {
  const words: string[] = [];
  const paragraphs = new Set<number>();
  const candidates: Candidate[] = [];
  const pageStarts: Array<{ page: number; index: number }> = [];

  for (const page of layouts) {
    const body = page.body.filter((l) => !isRunningHead(l, 2000));
    if (body.length === 0) continue;
    pageStarts.push({ page: page.page, index: words.length });

    // Recuo de parágrafo: comparado à borda esquerda das linhas desta página.
    const lefts = body.map((l) => l.x0).sort((a, b) => a - b);
    const columnLeft = lefts[Math.floor(lefts.length * 0.3)] ?? page.bodyLeft;

    // Índice da primeira palavra de cada linha, para posicionar a marginália.
    const lineStart: Array<{ y: number; index: number }> = [];

    for (const line of body) {
      lineStart.push({ y: line.y, index: words.length });
      if (line.x0 > columnLeft + 20) paragraphs.add(words.length);

      const raw = line.words
        .filter((w) => !isNoise(w.text, w.conf))
        .map((w) => cleanWord(w.text))
        .filter(Boolean);
      words.push(...dehyphenate(raw));
    }

    // Cada token da margem vai para a linha do corpo mais próxima em y.
    for (const w of page.margin) {
      // Marcador real sai com confiança alta (`b:92`, `c:84`, `d:93`); o que vem
      // abaixo disso é mancha do papel lida como letra.
      if (w.conf < 55) continue;
      const parsed = parseMarker(w.text, range);
      if (!parsed) continue;
      const cy = (w.y0 + w.y1) / 2;
      let best = lineStart[0];
      let bestDist = Infinity;
      for (const ls of lineStart) {
        const d = Math.abs(ls.y - cy);
        if (d < bestDist) {
          bestDist = d;
          best = ls;
        }
      }
      if (!best || bestDist > 120) continue;
      candidates.push({
        pos: best.index,
        page: parsed.page,
        letter: parsed.letter,
        raw: w.text,
        weak: parsed.weak,
      });
    }
  }

  candidates.sort((a, b) => a.pos - b.pos);
  return { words, pageStarts, paragraphs, candidates };
}

/**
 * Onde termina o aparato crítico e começa o diálogo.
 *
 * Cada volume abre com uma introdução longa — no da República são mais de vinte
 * mil palavras de estudo, com notas e bibliografia. Esse texto não tem
 * marginália Stephanus, ao contrário do diálogo, onde a edição imprime uma
 * marca a cada poucas dezenas de palavras.
 *
 * Sem esse corte, as primeiras seções são extrapoladas para trás e acabam
 * recebendo trechos da bibliografia — foi o que aconteceu com o 327a, que veio
 * cheio de "Taylor, Plato: The man and his work".
 */
export function findBodyStart(stream: Stream, bin = 2500): number {
  if (stream.candidates.length < 40) return 0;

  const bins: number[] = [];
  for (let i = 0; i < stream.words.length; i += bin) {
    bins.push(stream.candidates.filter((c) => c.pos >= i && c.pos < i + bin).length);
  }
  if (bins.length < 6) return 0;

  // Referência tirada da segunda metade, já certamente dentro do diálogo.
  const tail = bins.slice(Math.floor(bins.length / 2)).sort((a, b) => a - b);
  const reference = tail[Math.floor(tail.length / 2)] ?? 0;
  if (reference < 8) return 0;

  // Duas faixas seguidas acima do limiar: uma só poderia ser um pico casual
  // numa página de índice ou sumário.
  const threshold = reference * 0.65;
  let coarse = -1;
  for (let i = 0; i + 1 < bins.length; i++) {
    if (bins[i]! >= threshold && bins[i + 1]! >= threshold) {
      coarse = i * bin;
      break;
    }
  }
  if (coarse <= 0) return 0;

  // Refina: o primeiro marcador do diálogo vem poucas palavras depois da sua
  // abertura, então recuar dali até o início de parágrafo cai exatamente na
  // primeira frase — "Desci ontem ao Pireu…", no caso da República.
  const first = stream.candidates.find((c) => c.pos >= coarse);
  if (!first) return coarse;
  for (let p = first.pos; p > first.pos - 250 && p > 0; p--) {
    if (stream.paragraphs.has(p)) return p;
  }
  return coarse;
}

/**
 * Move um limite estimado para o fim de frase mais próximo.
 *
 * Um limite interpolado cai numa palavra qualquer, o que faria a seção começar
 * no meio de uma oração. Como a estimativa já tem incerteza de algumas dezenas
 * de palavras, encostá-la na pontuação mais próxima não perde precisão nenhuma
 * e o texto passa a começar e terminar onde o sentido permite.
 */
export function snapToSentence(stream: Stream, pos: number, window = 25): number {
  if (pos <= 0 || pos >= stream.words.length) return pos;
  for (let d = 0; d <= window; d++) {
    for (const p of d === 0 ? [pos] : [pos - d, pos + d]) {
      if (p <= 0 || p >= stream.words.length) continue;
      if (stream.paragraphs.has(p)) return p;
      if (/[.!?;]["'»]?$/.test(stream.words[p - 1]!)) return p;
    }
  }
  return pos;
}

/** Texto de um intervalo do fluxo, com parágrafos restaurados. */
export function sliceText(stream: Stream, from: number, to: number): string {
  const parts: string[] = [];
  let current: string[] = [];
  for (let i = from; i < to && i < stream.words.length; i++) {
    if (i > from && stream.paragraphs.has(i) && current.length) {
      parts.push(current.join(" "));
      current = [];
    }
    current.push(stream.words[i]!);
  }
  if (current.length) parts.push(current.join(" "));
  return parts
    .map((p) => p.replace(/\s+([,.;:!?»])/g, "$1").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}
