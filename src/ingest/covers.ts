/**
 * Capas tipográficas geradas.
 *
 * Diálogos de Platão não têm capa: não existe arte de referência e usar bustos
 * genéricos deixaria as 36 iguais. A capa então é composta do que a obra de fato
 * tem — título grego, título português e posição no corpus.
 *
 * Duas escolhas carregam informação em vez de decoração:
 *  · a cor vem da tetralogia de Trasilo, então o grid agrupa visualmente o que a
 *    tradição já agrupava;
 *  · a borda codifica autenticidade — sólida para autêntico, tracejada para
 *    duvidoso, pontilhada para espúrio — de modo que o leitor vê, ao bater o
 *    olho, que o Hiparco não está no mesmo pé que o Fédon.
 */

import type { WorkDef, Authenticity } from "./works.ts";

const W = 300;
const H = 450;

/** Paleta de cerâmica ática: ocres, vinhos e verdes queimados, nada saturado. */
const TETRALOGY_COLOR: Record<number, string> = {
  1: "#7b2d26", // vermelho-figura — o julgamento e a morte
  2: "#2f4858", // ardósia — linguagem e conhecimento
  3: "#5d3a5e", // púrpura — amor e dialética
  4: "#8a5a2b", // ocre
  5: "#3d5443", // oliva
  6: "#6d4429", // sépia
  7: "#454372", // índigo
  8: "#1e3b3b", // petróleo — a cidade e o cosmos
  9: "#5a3030", // vinho — a lei
};

const INK = "#f4efe3";
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];

const BORDER_DASH: Record<Authenticity, string> = {
  genuine: "",
  disputed: ' stroke-dasharray="8 5"',
  spurious: ' stroke-dasharray="1.5 4"',
};

const FONT = "Georgia, 'Times New Roman', 'GFS Didot', serif";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Quebra em linhas cabendo em `maxWidth`, estimando largura média do serif. */
function wrap(text: string, fontSize: number, maxWidth: number): string[] {
  const perChar = fontSize * 0.5;
  const maxChars = Math.max(6, Math.floor(maxWidth / perChar));
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Reduz o corpo até o título caber em no máximo `maxLines`. */
function fit(text: string, start: number, maxWidth: number, maxLines: number) {
  let size = start;
  let lines = wrap(text, size, maxWidth);
  while (lines.length > maxLines && size > 15) {
    size -= 2;
    lines = wrap(text, size, maxWidth);
  }
  return { size, lines };
}

export function renderCover(work: WorkDef): string {
  const bg = TETRALOGY_COLOR[work.tetralogy] ?? "#333";
  const inner = 18;
  const boxW = W - inner * 2;

  const grc = fit(work.titleGrc, 34, boxW - 20, 3);
  const pt = fit(work.titlePt.toUpperCase(), 15, boxW - 24, 2);

  // Bloco central: título grego, filete, título português.
  const grcHeight = grc.lines.length * grc.size * 1.16;
  const ptHeight = pt.lines.length * pt.size * 1.35;
  const blockH = grcHeight + 26 + ptHeight;
  let y = H / 2 - blockH / 2 + grc.size * 0.85;

  const grcLines = grc.lines
    .map((l, i) => {
      const dy = i === 0 ? 0 : grc.size * 1.16;
      return `<tspan x="${W / 2}" dy="${dy}">${esc(l)}</tspan>`;
    })
    .join("");

  const ruleY = y + (grc.lines.length - 1) * grc.size * 1.16 + 20;
  const ptY = ruleY + 24;

  const ptLines = pt.lines
    .map((l, i) => {
      const dy = i === 0 ? 0 : pt.size * 1.35;
      return `<tspan x="${W / 2}" dy="${dy}">${esc(l)}</tspan>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(work.titlePt)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.10"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.22"/>
    </linearGradient>
  </defs>

  <rect width="${W}" height="${H}" fill="${bg}"/>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <!-- lombada -->
  <rect width="9" height="${H}" fill="#000" opacity="0.20"/>

  <rect x="${inner}" y="${inner}" width="${boxW}" height="${H - inner * 2}"
        fill="none" stroke="${INK}" stroke-opacity="0.5" stroke-width="1.1"${BORDER_DASH[work.authenticity]}/>

  <text x="${W / 2}" y="62" text-anchor="middle" fill="${INK}" fill-opacity="0.75"
        font-family="${FONT}" font-size="12" letter-spacing="5.5">ΠΛΑΤΩΝ</text>

  <text x="${W / 2}" y="${y}" text-anchor="middle" fill="${INK}"
        font-family="${FONT}" font-size="${grc.size}">${grcLines}</text>

  <line x1="${W / 2 - 26}" y1="${ruleY}" x2="${W / 2 + 26}" y2="${ruleY}"
        stroke="${INK}" stroke-opacity="0.55" stroke-width="1"/>

  <text x="${W / 2}" y="${ptY}" text-anchor="middle" fill="${INK}" fill-opacity="0.88"
        font-family="${FONT}" font-size="${pt.size}" letter-spacing="2.2">${ptLines}</text>

  <text x="${W / 2}" y="${H - 34}" text-anchor="middle" fill="${INK}" fill-opacity="0.6"
        font-family="${FONT}" font-size="11" letter-spacing="2.5">${ROMAN[work.tetralogy]}</text>
</svg>
`;
}
