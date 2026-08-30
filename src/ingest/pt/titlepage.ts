/**
 * Detecção das folhas de rosto que abrem cada diálogo.
 *
 * É o sinal mais forte do volume, e o único que dá a fronteira exata em vez de
 * estimada. A edição da UFPA abre cada diálogo com uma página quase vazia:
 *
 *     FEDÃO
 *     (Ou: Sobre a alma. Gênero moral)
 *     Personagens: Equécrates — Fedão — Apolodoro …
 *
 * O que a distingue não é o corpo da letra — medi, e o título sai com fonte
 * pouco maior que a do texto — mas a **escassez**: cinco a doze linhas contra as
 * quarenta e poucas de uma página cheia. E o diálogo começa na página seguinte,
 * que traz o primeiro marcador Stephanus da obra.
 *
 * Sem isso a fronteira entre diálogos vinha de estimativa, e a abertura de
 * alguns trazia o fim do anterior: o Fédon 57a exibia o desfecho do Banquete.
 */

import type { OcrPage } from "./ocr.ts";
import { toLines } from "./layout.ts";
import type { Stream } from "./text.ts";

/**
 * Grafias usadas por Nunes que divergem do catálogo canônico.
 *
 * A edição não segue a forma que o corpus adota: escreve "Fedão" por Fédon,
 * "Teagenes" por Teages e "O Segundo Alcibíades" por Alcibíades II. Registrar as
 * variantes é mais honesto que forçar o catálogo à grafia de uma edição só.
 */
const NUNES_TITLES: Record<string, string[]> = {
  fedon: ["Fedão"],
  eutifron: ["Eutifrone", "Eutífrone"],
  laques: ["Laquete"],
  lisis: ["Líside", "Liside"],
  apologia: ["Apologia de Sócrates", "Apologia"],
  criton: ["Critão"],
  menon: ["Menão"],
  protagoras: ["Portágoras"],
  teages: ["Teagenes", "Teágenes"],
  "alcibiades-i": ["O Primeiro Alcibíades", "Primeiro Alcibíades"],
  "alcibiades-ii": ["O Segundo Alcibíades", "Segundo Alcibíades"],
  "hipias-maior": ["Hípias Maior", "Grande Hípias"],
  "hipias-menor": ["Hípias Menor", "Pequeno Hípias"],
  banquete: ["Banquete"],
  republica: ["República"],
  leis: ["Leis"],
  cartas: ["Cartas", "Epístolas"],
  "os-rivais": ["Rivais", "Os Rivais"],
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

/** Formas aceitáveis do título de uma obra, já normalizadas. */
export function titleVariants(slug: string, titlePt: string): string[] {
  const all = [titlePt, ...(NUNES_TITLES[slug] ?? [])];
  const out = new Set<string>();
  for (const t of all) {
    const f = fold(t);
    if (f.length >= 4) out.add(f);
    // Sem o artigo: a folha de rosto às vezes traz "BANQUETE" sozinho.
    const noArticle = f.replace(/^(O|A|AS|OS)\s+/, "");
    if (noArticle.length >= 4) out.add(noArticle);
  }
  return [...out];
}

export interface TitlePage {
  slug: string;
  page: number;
  /** Índice, no fluxo, da primeira palavra depois da folha de rosto. */
  startsAt: number;
}

/**
 * Encontra as folhas de rosto e devolve onde cada diálogo começa de fato.
 *
 * Uma página é candidata quando tem poucas linhas — menos da metade da mediana
 * do volume — e pelo menos três, para excluir página em branco e estampa. O
 * título é procurado no texto dessa página; se casar com uma obra esperada, o
 * início do diálogo é a primeira palavra da próxima página com corpo.
 */
export function findTitlePages(
  /**
   * Todas as páginas, inclusive as que `isReadable` rejeita.
   *
   * Aquele filtro exige vinte e cinco palavras para descartar estampas, e uma
   * folha de rosto tem menos que isso — passar só as páginas legíveis eliminava
   * justamente o que se quer encontrar.
   */
  pages: OcrPage[],
  stream: Stream,
  candidates: Array<{ slug: string; titlePt: string }>,
): TitlePage[] {
  if (pages.length < 5) return [];

  const lineCounts = pages.map((p) => toLines(p.words).filter((l) => l.text.trim()).length);
  // Mediana só das páginas com texto: incluir as esparsas rebaixaria a
  // referência e o critério deixaria de distinguir.
  const sorted = lineCounts.filter((n) => n >= 10).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  if (median < 10) return [];

  const variants = candidates.map((c) => ({
    slug: c.slug,
    forms: titleVariants(c.slug, c.titlePt),
  }));

  const found: TitlePage[] = [];
  const used = new Set<string>();

  for (const [i, page] of pages.entries()) {
    const lines = lineCounts[i]!;
    if (lines < 3 || lines > median * 0.45) continue;

    // Espaços nas pontas para casar palavra inteira: sem isso "POLITICOS", no
    // corpo de outra página, casava com o título "Político".
    const text = ` ${fold(toLines(page.words).map((l) => l.text).join(" "))} `;

    // A capa do volume e o índice também são páginas esparsas, mas listam vários
    // diálogos de uma vez — "DIÁLOGOS VOL. III-IV PROTÁGORAS — GÓRGIAS — O
    // BANQUETE — FEDÃO". Casavam com o primeiro da lista e consumiam o nome,
    // impedindo que a folha de rosto verdadeira fosse encontrada adiante.
    // Toda folha de rosto traz a mesma estrutura — "(Ou: Sobre a alma. Gênero
    // moral)" e "Personagens: …". Exigi-la elimina páginas esparsas da
    // introdução que apenas mencionam o nome do diálogo: uma delas, no volume
    // XI, casava com "Timeu" e levava a abertura para dentro da bibliografia.
    // A estrutura "(Ou: … Gênero …) / Personagens:" identifica a folha de rosto
    // com segurança, mas nem toda a traz: as da Apologia e do Critão têm três a
    // cinco linhas e só o título. Para essas, a própria escassez basta —
    // exigi-la elimina as páginas esparsas da introdução, que são bem mais
    // cheias, como a que mencionava "Timeu" em treze linhas.
    const structured = /\bPERSONAGENS\b|\bGENERO\b/.test(text);
    if (!structured && lines > 8) continue;
    if (/\bINDICE\b|\bVOL\b|\bSUMARIO\b/.test(text)) continue;

    // Procura o título só no que vem ANTES da lista de personagens.
    //
    // A folha de rosto imprime o título acima, e os interlocutores abaixo. Como
    // vários interlocutores dão nome a outros diálogos — a do Timeu lista
    // "Sócrates — Crítias — Timeu — Hermócrates", e Crítias é obra do mesmo
    // volume —, casar na página inteira produzia dois resultados e a regra de
    // desempate descartava a folha verdadeira.
    // O espaço final é reposto porque o separador do split o consome, e a
    // comparação abaixo depende de fronteira de palavra dos dois lados.
    const head = `${text.split(/ (?:PERSONAGENS|OU|GENERO) /)[0] ?? text} `;

    const matches = variants.filter((v) => v.forms.some((f) => head.includes(` ${f} `)));
    if (matches.length !== 1) continue;

    const v = matches[0]!;
    if (used.has(v.slug)) continue;

    // O diálogo começa na primeira página com corpo depois desta.
    const next = stream.pageStarts.find((ps) => ps.page > page.page);
    if (!next) continue;

    found.push({ slug: v.slug, page: page.page, startsAt: next.index });
    used.add(v.slug);
  }

  return found.sort((a, b) => a.startsAt - b.startsAt);
}
