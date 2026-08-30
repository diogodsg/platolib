/**
 * Normalização para busca, preservando comprimento.
 *
 * Por que existe: o tokenizador `unicode61` do SQLite não remove diacríticos
 * gregos em ajuste nenhum — `remove_diacritics=2` converte café→cafe mas deixa
 * δικαιοσύνη intacto. Na prática, buscar em grego exigiria digitar os acentos
 * politônicos exatos, o que ninguém faz.
 *
 * A solução é indexar uma coluna normalizada à parte. O detalhe que a torna
 * exata: normalizamos CARACTERE A CARACTERE, garantindo que a saída tenha
 * exatamente o mesmo comprimento da entrada. Assim os deslocamentos do índice
 * casam 1:1 com o texto legível, e um trecho encontrado no texto sem acento
 * pode ser recortado do texto COM acento pela mesma posição.
 *
 * Isso vale porque toda letra grega precomposta decompõe em uma única letra
 * base mais marcas — inclusive ᾅ e ᾳ. O único caso do corpus que fugia disso
 * era um acento combinante solto, sem letra base, em Cartas 359e.
 */

/** Normaliza um caractere, sempre devolvendo exatamente um caractere. */
function normChar(c: string): string {
  const stripped = c.normalize("NFD").replace(/\p{M}+/gu, "").normalize("NFC");
  // Marca combinante solta (sem letra base): vira espaço para não encurtar.
  if (stripped.length === 0) return " ";
  const lower = stripped.toLowerCase();
  const out = lower.length === 1 ? lower : stripped;
  // Sigma final e medial devem casar entre si.
  return out === "ς" ? "σ" : out;
}

/**
 * Versão do texto usada no índice: sem acentos, minúscula, sigma unificado.
 * Garante `norm(s).length === s.length`.
 */
export function normalize(s: string): string {
  let out = "";
  for (const c of s) out += normChar(c);
  return out;
}

/**
 * Recorta um trecho de `plain` em torno da primeira ocorrência marcada em
 * `marked` — o resultado de highlight() sobre a coluna normalizada.
 *
 * Como normalize() preserva comprimento, as posições calculadas em `marked`
 * (descontados os marcadores) valem diretamente em `plain`, e o trecho sai com
 * a acentuação original.
 */
export function snippetFrom(
  plain: string,
  marked: string,
  open: string,
  close: string,
  window = 160,
): { text: string; ranges: Array<[number, number]> } {
  const ranges: Array<[number, number]> = [];
  let plainIdx = 0;
  let i = 0;
  let start = -1;

  while (i < marked.length) {
    if (marked.startsWith(open, i)) {
      start = plainIdx;
      i += open.length;
    } else if (marked.startsWith(close, i)) {
      if (start >= 0) ranges.push([start, plainIdx]);
      start = -1;
      i += close.length;
    } else {
      i++;
      plainIdx++;
    }
  }

  if (ranges.length === 0) {
    return { text: plain.slice(0, window), ranges: [] };
  }

  const first = ranges[0]!;
  const last = ranges.at(-1)!;
  let from = Math.max(0, first[0] - Math.floor(window / 3));
  let to = Math.min(plain.length, Math.max(last[1] + Math.floor(window / 2), from + window));

  // Não corta palavras ao meio.
  if (from > 0) {
    const sp = plain.indexOf(" ", from);
    if (sp >= 0 && sp < first[0]) from = sp + 1;
  }
  if (to < plain.length) {
    const sp = plain.lastIndexOf(" ", to);
    if (sp > last[1]) to = sp;
  }

  return {
    text: (from > 0 ? "… " : "") + plain.slice(from, to) + (to < plain.length ? " …" : ""),
    ranges: ranges.map(([a, b]) => [a - from + (from > 0 ? 2 : 0), b - from + (from > 0 ? 2 : 0)]),
  };
}
