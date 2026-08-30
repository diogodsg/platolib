/**
 * Análise de layout: separa marginália, cabeçalho e corpo.
 *
 * A edição da UFPA imprime a referência Stephanus na margem esquerda — só a
 * letra (`c`, `d`, `e`) na maior parte das linhas, e o número completo
 * (`452 a`) quando a página Stephanus vira. O corpo fica numa coluna à direita
 * disso.
 *
 * A separação é geométrica, não textual: agrupamos palavras em linhas por
 * coordenada y, tomamos a borda esquerda dominante das linhas como início do
 * corpo, e tudo que estiver à esquerda dela é candidato a marginália. O scan é
 * torto e a posição da coluna varia de página para página, então a borda é
 * calculada por página, nunca fixada.
 */

import type { OcrPage, OcrWord } from "./ocr.ts";

export interface Line {
  y: number;
  x0: number;
  x1: number;
  words: OcrWord[];
  text: string;
}

export interface PageLayout {
  page: number;
  /** Borda esquerda da coluna de texto, em pixels. */
  bodyLeft: number;
  header: Line[];
  body: Line[];
  margin: OcrWord[];
}

/** Agrupa palavras em linhas pela sobreposição vertical. */
export function toLines(words: OcrWord[]): Line[] {
  const sorted = [...words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const lines: Line[] = [];

  for (const w of sorted) {
    const h = w.y1 - w.y0;
    const last = lines.at(-1);
    const center = (w.y0 + w.y1) / 2;
    // Compara com o y da PRIMEIRA palavra da linha, deliberadamente.
    //
    // Usar a última seria mais tolerante ao scan torto, mas faz a referência
    // derivar a cada palavra, e duas linhas físicas acabam fundidas numa só —
    // com as palavras reordenadas por x, o fim de uma linha cola no fim da
    // outra e "justi-" + "com-" viram "justicom-".
    //
    // O preço é que a última palavra de uma linha muito larga às vezes vira
    // linha própria. Isso é inofensivo: a ordem de leitura se mantém, e o
    // limite de recuo do detector de parágrafo impede que ela seja lida como
    // início de parágrafo.
    const sameLine = last && Math.abs(center - last.y) < Math.max(10, h * 0.6);
    if (sameLine) {
      last.words.push(w);
      last.x0 = Math.min(last.x0, w.x0);
      last.x1 = Math.max(last.x1, w.x1);
    } else {
      lines.push({ y: center, x0: w.x0, x1: w.x1, words: [w], text: "" });
    }
  }

  for (const l of lines) {
    l.words.sort((a, b) => a.x0 - b.x0);
    l.text = l.words.map((w) => w.text).join(" ");
  }
  return lines;
}

/** Mediana simples; devolve 0 para lista vazia. */
function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/**
 * Encontra a borda esquerda do corpo.
 *
 * Usa as linhas longas — as curtas são justamente marginália, cabeçalho e fim
 * de parágrafo, que enviesariam a medida. A mediana resiste às poucas linhas
 * que começam recuadas por início de parágrafo.
 */
function findBodyLeft(lines: Line[], pageWidth: number): number {
  const long = lines.filter((l) => l.x1 - l.x0 > pageWidth * 0.35);
  if (long.length < 3) return median(lines.map((l) => l.x0));
  const lefts = long.map((l) => l.x0);
  const med = median(lefts);
  // Linhas de parágrafo recuam à direita da mediana; as que começam à esquerda
  // dela são o alinhamento real da coluna.
  const aligned = lefts.filter((x) => x <= med + 8);
  return aligned.length ? median(aligned) : med;
}

/**
 * Decide se a página contém texto legível.
 *
 * O volume traz estampas — reproduções de pinturas em meio-tom, inseridas a
 * cada caderno. O OCR encontra "palavras" na trama do meio-tom e devolve
 * centenas de tokens de lixo, que entrariam no texto como ruído puro. A
 * confiança separa isso sem ambiguidade: as páginas de texto ficam em torno de
 * 85, e as estampas entre 15 e 30.
 */
export function isReadable(page: OcrPage): boolean {
  if (page.words.length < 25) return false;
  const mean =
    page.words.reduce((s, w) => s + w.conf, 0) / page.words.length;
  const lowRatio =
    page.words.filter((w) => w.conf < 50).length / page.words.length;
  return mean >= 62 && lowRatio <= 0.45;
}

export function analyze(page: OcrPage): PageLayout {
  const lines = toLines(page.words);
  const bodyLeft = findBodyLeft(lines, page.width);

  // Cabeçalho: primeira linha se estiver bem acima do bloco de texto.
  const header: Line[] = [];
  const rest: Line[] = [];
  const bodyTop = page.height * 0.09;
  for (const l of lines) {
    if (l.y < bodyTop) header.push(l);
    else rest.push(l);
  }

  const margin: OcrWord[] = [];
  const body: Line[] = [];
  const cut = bodyLeft - 25;

  for (const l of rest) {
    let words = [...l.words];

    // Corte por coluna: claramente à esquerda do bloco de texto.
    while (words.length > 1 && words[0]!.x1 < cut) {
      margin.push(words.shift()!);
    }

    // Corte por vão. A marginália não fica sempre longe o bastante para o corte
    // por coluna pegá-la — o scan é torto e a coluna oscila. Mas ela sempre fica
    // SEPARADA: entre o `c` da margem e o início do texto há um vão muito maior
    // que um espaço entre palavras. Esse afastamento é o sinal mais confiável.
    for (;;) {
      if (words.length < 3) break;
      const first = words[0]!;
      if (first.text.length > 3) break;
      const gaps = words.slice(1).map((w, i) => w.x0 - words[i]!.x1);
      const inner = gaps.slice(1).filter((g) => g > 0).sort((a, b) => a - b);
      const typical = inner[Math.floor(inner.length / 2)] ?? 0;
      if (typical <= 0 || gaps[0]! < typical * 2.6) break;
      margin.push(words.shift()!);
    }

    if (words.length) {
      body.push({
        y: l.y,
        x0: words[0]!.x0,
        x1: words.at(-1)!.x1,
        words,
        text: words.map((w) => w.text).join(" "),
      });
    }
  }

  return { page: page.page, bodyLeft, header, body, margin };
}
