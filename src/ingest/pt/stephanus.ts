/**
 * Recuperação das referências Stephanus a partir da marginália OCRada.
 *
 * O OCR da margem é ruidoso por natureza: são caracteres isolados, em corpo
 * pequeno, na borda do papel, onde o scan degrada mais. Vimos `Í151a` no lugar
 * de `451a`, além de sujeira como `|`, `:` e `€`.
 *
 * A chave é que NÃO precisamos confiar nesse OCR. A sequência correta de seções
 * de cada diálogo já está no banco, extraída do TEI grego — sabemos exatamente
 * que a República vai de 327a a 621d, seção por seção. O problema deixa de ser
 * "ler a margem" e passa a ser "descobrir onde, no texto português, cai cada
 * seção que já sabemos existir": um alinhamento de sequências contra uma
 * referência conhecida, que absorve erro de OCR com folga.
 */

/** Interpretação possível de um token da margem. */
export interface Candidate {
  /** Índice da palavra no fluxo de texto do corpo, onde o marcador incide. */
  pos: number;
  page: number | null;
  letter: string | null;
  raw: string;
  /** Leitura duvidosa: conta como evidência, mas vale menos no alinhamento. */
  weak?: boolean;
}

export interface Ref {
  page: number;
  letter: string;
  stephanus: string;
}

/** Confusões típicas do tesseract entre dígitos e letras neste corpo pequeno. */
const AS_DIGIT: Record<string, string> = {
  l: "1", I: "1", i: "1", "|": "1", "!": "1", í: "1", Í: "1", "[": "1", "]": "1",
  O: "0", o: "0", Q: "0", D: "0", U: "0",
  S: "5", s: "5", Z: "2", z: "2", B: "8", G: "6", T: "7", g: "9", q: "9",
};

const AS_LETTER: Record<string, string> = {
  "€": "e", "£": "e", é: "e", ê: "e", è: "e",
  à: "a", á: "a", â: "a", ã: "a", À: "a", Á: "a",
  "6": "b", "0": "o", "¢": "c", "(": "c", "<": "c",
};

const normDigits = (s: string) =>
  [...s].map((c) => AS_DIGIT[c] ?? c).join("");

const normLetter = (c: string) =>
  (AS_LETTER[c] ?? c).toLowerCase();

/**
 * O trecho parece um número mal lido, e não uma palavra?
 *
 * Sem essa checagem, o mapeamento de confusões age sobre qualquer coisa e
 * palavra corriqueira do português vira página: `q`→9 e `u`→0 transformavam
 * "que" na página 90, "se" na 5 e "Ela" na 1. Eram centenas de marcadores
 * falsos, e eles deslocavam o alinhamento inteiro.
 *
 * A exigência é simples: pelo menos metade dos caracteres já tem de ser dígito
 * de verdade. "Í151" passa (três de quatro), "qu" não passa (nenhum).
 */
function looksNumeric(s: string): boolean {
  if (!s) return false;
  const real = [...s].filter((c) => c >= "0" && c <= "9").length;
  return real >= 1 && real / s.length >= 0.5;
}

/**
 * Interpreta um token da margem. Permissivo de propósito: é o alinhamento que
 * decide o que vale, então rejeitar cedo demais custaria âncoras boas.
 */
export function parseMarker(
  raw: string,
  range?: { min: number; max: number },
): { page: number | null; letter: string | null; weak?: boolean } | null {
  const inRange = (p: number) => !range || (p >= range.min && p <= range.max);
  const s = raw.replace(/[^\w€£¢|!\[\]().]/g, "").trim();
  if (!s || s.length > 5) return null;

  // Só a letra: o caso mais comum, uma vez que a página só é impressa quando vira.
  if (s.length === 1) {
    const l = normLetter(s);
    if (!/^[a-e]$/.test(l)) return null;
    // A edição imprime a marginália em minúscula. Um "E" maiúsculo isolado é
    // quase sempre a conjunção portuguesa em início de período, arrastada da
    // primeira coluna — na República foram 350 desses contra ~190 de cada letra
    // legítima. Não se descarta de todo, porque o OCR às vezes maiusculiza um
    // marcador real; entra como evidência fraca e o alinhamento decide.
    return { page: null, letter: l, weak: /^[A-E]$/.test(s) };
  }

  // Página + letra, ex.: "452a", "Í151a".
  const m = /^(.{1,4}?)([a-eA-E€£¢àáâãÀÁ])$/.exec(s);
  if (m) {
    const head = m[1]!;
    const letter = normLetter(m[2]!);
    if (/^[a-e]$/.test(letter) && looksNumeric(head)) {
      const digits = normDigits(head).replace(/\D/g, "");
      const page = Number(digits);
      // Fora da faixa do volume, o número foi mal lido — mas a letra continua
      // valendo como âncora fraca, então preserva-se ela.
      return inRange(page) ? { page, letter } : { page: null, letter };
    }
  }

  // Só a página.
  if (looksNumeric(s)) {
    const digits = normDigits(s).replace(/\D/g, "");
    if (digits.length >= 2 && digits.length <= 3) {
      const page = Number(digits);
      return inRange(page) ? { page, letter: null } : null;
    }
  }
  return null;
}

interface Cell {
  score: number;
  /** 0 = casa, 1 = pula referência, 2 = pula candidato */
  from: 0 | 1 | 2;
}

const MATCH_BOTH = 6;
const MATCH_LETTER = 2;
const MISMATCH = -4;
const GAP_REF = -1;
const GAP_CAND = -2;

function scorePair(ref: Ref, cand: Candidate): number {
  const letterOk = cand.letter !== null && cand.letter === ref.letter;
  const pageOk = cand.page !== null && cand.page === ref.page;
  const w = cand.weak ? 0.35 : 1;

  if (pageOk && letterOk) return MATCH_BOTH * w;
  if (pageOk && cand.letter === null) return (MATCH_BOTH - 1) * w;
  if (letterOk && cand.page === null) return MATCH_LETTER * w;
  // Página quase certa: um dígito trocado ainda é evidência, não ruído.
  if (letterOk && cand.page !== null && Math.abs(cand.page - ref.page) <= 1) {
    return MATCH_LETTER * w;
  }
  return MISMATCH;
}

/**
 * Remove âncoras isoladas nas pontas.
 *
 * O volume traz uma introdução crítica que cita Stephanus no corpo do texto
 * ("a paridade indivíduo-Pólis (434 e)"). Uma dessas citações pode casar por
 * acaso com a primeira seção e arrastar a abertura do diálogo milhares de
 * palavras para trás. Uma âncora legítima fica a algumas dezenas de palavras da
 * seguinte; uma casual fica a milhares. A densidade denuncia.
 */
function dropOutliers(matched: Map<number, number>): Map<number, number> {
  const keys = [...matched.keys()].sort((a, b) => a - b);
  if (keys.length < 6) return matched;

  const density: number[] = [];
  for (let i = 1; i < keys.length; i++) {
    const di = keys[i]! - keys[i - 1]!;
    density.push((matched.get(keys[i]!)! - matched.get(keys[i - 1]!)!) / di);
  }
  const sorted = [...density].sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)] ?? 0;
  if (med <= 0) return matched;

  const out = new Map(matched);
  // Só as pontas: no miolo, um salto grande costuma ser página perdida, não
  // âncora falsa, e remover ali abriria buracos onde havia informação boa.
  while (out.size > 4) {
    const ks = [...out.keys()].sort((a, b) => a - b);
    const first = ks[0]!;
    const gap = (out.get(ks[1]!)! - out.get(first)!) / (ks[1]! - first);
    if (gap > med * 5) out.delete(first);
    else break;
  }
  while (out.size > 4) {
    const ks = [...out.keys()].sort((a, b) => a - b);
    const last = ks.at(-1)!;
    const prev = ks.at(-2)!;
    const gap = (out.get(last)! - out.get(prev)!) / (last - prev);
    if (gap > med * 5) out.delete(last);
    else break;
  }
  return out;
}

export interface Anchor {
  ref: Ref;
  /** Posição no fluxo de palavras do corpo. */
  pos: number;
  /** Verdadeiro quando a posição foi interpolada por falta de marcador legível. */
  interpolated: boolean;
}

/**
 * Alinha os candidatos lidos da margem contra a lista verdadeira de seções.
 *
 * Global na referência (toda seção precisa receber uma posição) e com folga
 * livre nas pontas do lado dos candidatos, porque o volume traz capa, prefácio
 * e índice antes e depois do diálogo, cujos números não são Stephanus.
 *
 * Seções que não casaram com nenhum marcador legível recebem posição
 * interpolada entre as âncoras vizinhas — o texto é distribuído
 * proporcionalmente, o que é aproximado mas mantém a ordem correta.
 */
/**
 * Descarta os marcadores do aparato que precede o diálogo.
 *
 * O volume abre com uma introdução crítica que cita Stephanus no corpo do texto
 * ("(434 e)", "Pólis 434e"). Esses números são reais, mas não marcam a posição
 * de nada — e como caem antes do diálogo, arrastam a abertura para trás.
 *
 * O que os distingue é a densidade: dentro do diálogo a edição imprime um
 * marcador a cada poucas dezenas de palavras, de forma regular; na introdução
 * eles aparecem esparsos. Cortamos tudo que vem antes do primeiro trecho denso.
 */
function dropPreamble(cands: Candidate[]): Candidate[] {
  const WINDOW = 8;
  if (cands.length < WINDOW * 3) return cands;

  const spans: number[] = [];
  for (let i = 0; i + WINDOW < cands.length; i++) {
    spans.push(cands[i + WINDOW]!.pos - cands[i]!.pos);
  }
  const sorted = [...spans].sort((a, b) => a - b);
  const typical = sorted[Math.floor(sorted.length / 2)] ?? 0;
  if (typical <= 0) return cands;

  const start = spans.findIndex((s) => s <= typical * 2);
  return start > 0 ? cands.slice(start) : cands;
}

export function align(
  refs: Ref[],
  candidates: Candidate[],
  /** Limites conhecidos do texto do diálogo, para não extrapolar para fora. */
  bounds?: { start: number; end: number },
): Anchor[] {
  const n = refs.length;
  const cands = dropPreamble(candidates);
  const m = cands.length;
  if (n === 0) return [];

  // dp[i][j]: melhor pontuação alinhando refs[0..i) com cands[0..j).
  const dp: Cell[][] = Array.from({ length: n + 1 }, () =>
    new Array<Cell>(m + 1).fill({ score: 0, from: 0 }),
  );

  dp[0] = new Array(m + 1).fill(null).map(() => ({ score: 0, from: 2 as const }));
  for (let i = 1; i <= n; i++) {
    dp[i]![0] = { score: dp[i - 1]![0]!.score + GAP_REF, from: 1 };
  }

  for (let i = 1; i <= n; i++) {
    const ref = refs[i - 1]!;
    for (let j = 1; j <= m; j++) {
      const diag = dp[i - 1]![j - 1]!.score + scorePair(ref, cands[j - 1]!);
      const skipRef = dp[i - 1]![j]!.score + GAP_REF;
      const skipCand = dp[i]![j - 1]!.score + GAP_CAND;
      let best = diag;
      let from: 0 | 1 | 2 = 0;
      if (skipRef > best) {
        best = skipRef;
        from = 1;
      }
      if (skipCand > best) {
        best = skipCand;
        from = 2;
      }
      dp[i]![j] = { score: best, from };
    }
  }

  // Fim livre no lado dos candidatos: escolhe a melhor coluna da última linha.
  let bestJ = 0;
  for (let j = 0; j <= m; j++) {
    if (dp[n]![j]!.score > dp[n]![bestJ]!.score) bestJ = j;
  }

  let matched = new Map<number, number>(); // índice da ref -> pos
  let i = n;
  let j = bestJ;
  while (i > 0) {
    const cell = dp[i]![j]!;
    if (cell.from === 0 && j > 0) {
      if (scorePair(refs[i - 1]!, cands[j - 1]!) > 0) {
        matched.set(i - 1, cands[j - 1]!.pos);
      }
      i--;
      j--;
    } else if (cell.from === 1) {
      i--;
    } else {
      j--;
      if (j < 0) break;
    }
  }

  // Interpola as seções sem âncora legível.
  matched = dropOutliers(matched);
  const anchors: Anchor[] = new Array(n);
  const known = [...matched.keys()].sort((a, b) => a - b);
  if (known.length === 0) return [];

  for (let k = 0; k < n; k++) {
    const pos = matched.get(k);
    if (pos !== undefined) {
      anchors[k] = { ref: refs[k]!, pos, interpolated: false };
      continue;
    }
    const before = known.filter((x) => x < k).at(-1);
    const after = known.find((x) => x > k);
    let estimated: number;
    if (before !== undefined && after !== undefined) {
      const a = matched.get(before)!;
      const b = matched.get(after)!;
      estimated = Math.round(a + ((b - a) * (k - before)) / (after - before));
    } else if (before === undefined && bounds) {
      // Antes da primeira âncora.
      //
      // O trecho recebido pode começar cedo demais, dentro do diálogo anterior —
      // a fronteira entre diálogos é estimada e erra para os dois lados. Mas as
      // âncoras dizem onde o texto realmente está: se a primeira seção ancorada
      // é a k-ésima e caiu na posição p, o diálogo começa perto de p menos k
      // vezes a densidade. Fica-se com o mais tardio entre isso e o início do
      // trecho, porque começar tarde perde texto, e começar cedo mostra o fim do
      // diálogo anterior como se fosse a abertura deste.
      const first = known[0]!;
      const last = known.at(-1)!;
      const density =
        last > first ? (matched.get(last)! - matched.get(first)!) / (last - first) : 0;
      const extrapolated = matched.get(first)! - first * density;
      const start = Math.max(bounds.start, Math.round(extrapolated));
      const span = Math.max(0, matched.get(first)! - start);
      estimated = Math.round(start + (span * k) / Math.max(1, first));
    } else if (after === undefined && bounds) {
      const last = known.at(-1)!;
      const span = bounds.end - matched.get(last)!;
      estimated = Math.round(
        matched.get(last)! + (span * (k - last)) / Math.max(1, n - last),
      );
    } else {
      // Sem limites conhecidos: extrapola pela densidade média de palavras por
      // seção, o que ao menos mantém cada seção com algum texto.
      const first = known[0]!;
      const last = known.at(-1)!;
      const span = matched.get(last)! - matched.get(first)!;
      const perSection = last > first ? span / (last - first) : 0;
      const ref = before !== undefined ? last : first;
      estimated = Math.round(matched.get(ref)! + (k - ref) * perSection);
    }
    anchors[k] = { ref: refs[k]!, pos: Math.max(0, estimated), interpolated: true };
  }

  // Garante monotonicidade: a interpolação pode empatar posições.
  for (let k = 1; k < n; k++) {
    if (anchors[k]!.pos < anchors[k - 1]!.pos) anchors[k]!.pos = anchors[k - 1]!.pos;
  }
  return anchors;
}
