/**
 * Parser TEI → blocos ancorados em Stephanus.
 *
 * O problema central: os marcadores Stephanus do Perseus são *inline* e cortam
 * a árvore. Um único <p> pode conter três seções:
 *
 *   <p><said who="#Σωκράτης">
 *     <milestone unit="section" n="327a"/> κατέβην χθὲς …
 *     <milestone unit="section" n="327b"/> προσευξάμενοι δὲ …
 *   </said></p>
 *
 * Logo, não dá para segmentar percorrendo a hierarquia — a seção é um estado que
 * muda no meio do percurso. A leitura correta é linear: varremos os eventos do
 * documento em ordem, mantendo a seção corrente, o falante corrente e a divisão
 * estrutural corrente, e cortamos um bloco sempre que a seção ou o falante muda.
 *
 * As notas de rodapé da Loeb são extraídas para fora do texto e substituídas por
 * um marcador. Isso mantém o corpo limpo e, mais importante, impede que a erudição
 * do tradutor entre no índice de busca como se fosse texto de Platão.
 */

import { Parser } from "htmlparser2";

export interface TeiNote {
  idx: number;
  text: string;
}

export interface ParsedBlock {
  /** Referência Stephanus, ex.: "327a". Null antes do primeiro marcador. */
  stephanus: string | null;
  page: number | null;
  letter: string | null;
  /** Divisão estrutural: "1" para Livro I da República, carta 7, etc. */
  part: string | null;
  seq: number;
  speaker: string | null;
  html: string;
  plain: string;
  notes: TeiNote[];
}

export interface ParsedWork {
  title: string;
  translator: string | null;
  editor: string | null;
  sourceTitle: string | null;
  blocks: ParsedBlock[];
}

/** Elementos cujo conteúdo textual não pertence ao corpo da obra. */
const DROP_CONTENT = new Set(["teiheader", "note", "bibl", "ref", "figure"]);

/** Mapeamento de elemento TEI para tag HTML no leitor. */
const INLINE_TAGS: Record<string, string> = {
  foreign: "span",
  title: "em",
  emph: "em",
  q: "q",
  quote: "blockquote",
  l: "span",
  gloss: "em",
  add: "span",
  corr: "span",
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** "327a" → { page: 327, letter: "a" }. Tolera referências fora do padrão. */
function splitStephanus(ref: string): { page: number | null; letter: string | null } {
  const m = /^(\d+)\s*([a-e])?$/i.exec(ref.trim());
  if (!m || !m[1]) return { page: null, letter: null };
  return { page: Number(m[1]), letter: m[2]?.toLowerCase() ?? null };
}

/** Remove o "#" e espaços do atributo @who: "#Σωκράτης" → "Σωκράτης". */
function normalizeSpeaker(who: string | undefined): string | null {
  if (!who) return null;
  const first = who.split(/\s+/)[0];
  if (!first) return null;
  const name = first.replace(/^#/, "").trim();
  return name || null;
}

export function parseTei(xml: string): ParsedWork {
  const meta = {
    title: "",
    translator: null as string | null,
    editor: null as string | null,
    sourceTitle: null as string | null,
  };

  const blocks: ParsedBlock[] = [];

  // Estado do percurso linear.
  let inHeader = true;
  let inBody = false;
  let dropDepth = 0; // > 0 significa que estamos dentro de um elemento a ignorar
  let seq = 0;

  let curSection: string | null = null;
  let curPart: string | null = null;
  const speakerStack: string[] = [];

  let htmlBuf = "";
  let plainBuf = "";
  let notes: TeiNote[] = [];

  // Captura de texto para campos do cabeçalho.
  let capture: null | "title" | "translator" | "editor" | "sourceTitle" = null;
  let captureBuf = "";

  // Coleta de nota corrente.
  let noteDepth = 0;
  let noteBuf = "";

  const speaker = () => speakerStack.at(-1) ?? null;

  function flush() {
    const plain = plainBuf.replace(/\s+/g, " ").trim();
    const html = htmlBuf.trim();
    if (plain || notes.length) {
      const { page, letter } = curSection
        ? splitStephanus(curSection)
        : { page: null, letter: null };
      blocks.push({
        stephanus: curSection,
        page,
        letter,
        part: curPart,
        seq: seq++,
        speaker: speaker(),
        html,
        plain,
        notes,
      });
    }
    htmlBuf = "";
    plainBuf = "";
    notes = [];
  }

  const parser = new Parser(
    {
      onopentag(name, attrs) {
        const tag = name.toLowerCase();

        if (tag === "teiheader") {
          inHeader = true;
          return;
        }
        if (tag === "body") {
          inBody = true;
          return;
        }

        // ---- Cabeçalho: extrai metadados da edição ----
        if (inHeader) {
          if (tag === "title" && !meta.title) capture = "title";
          else if (tag === "title") capture = "sourceTitle";
          else if (tag === "editor") {
            capture = attrs.role === "translator" ? "translator" : "editor";
          }
          captureBuf = "";
          return;
        }

        if (!inBody) return;

        // ---- Notas: coletadas à parte, fora do corpo ----
        if (tag === "note") {
          noteDepth++;
          noteBuf = "";
          return;
        }
        if (noteDepth > 0) return; // markup dentro da nota vira texto puro

        if (DROP_CONTENT.has(tag)) {
          dropDepth++;
          return;
        }
        if (dropDepth > 0) return;

        // ---- Marcadores: onde a seção muda ----
        if (tag === "milestone") {
          const unit = attrs.unit;
          if (unit === "section" && attrs.n) {
            flush();
            curSection = attrs.n.trim();
          } else if (unit === "para") {
            htmlBuf += "</p><p>";
            plainBuf += " ";
          }
          // unit="page" é redundante: a página já está embutida em "327a".
          return;
        }

        // ---- Divisão estrutural: livro da República, carta, etc. ----
        if (tag === "div") {
          const sub = attrs.subtype;
          if (sub && sub !== "section" && attrs.n) {
            curPart = attrs.n.trim();
          }
          return;
        }

        // ---- Falante ----
        if (tag === "said") {
          const who = normalizeSpeaker(attrs.who);
          // rend="merge" indica continuação da mesma fala: não corta bloco.
          if (attrs.rend !== "merge" || who !== speaker()) flush();
          speakerStack.push(who ?? "");
          return;
        }

        if (tag === "lb") {
          htmlBuf += " ";
          plainBuf += " ";
          return;
        }
        if (tag === "gap") {
          htmlBuf += '<span class="gap">…</span>';
          plainBuf += " … ";
          return;
        }
        if (tag === "head") {
          flush();
          htmlBuf += "<h3>";
          return;
        }

        const html = INLINE_TAGS[tag];
        if (html) {
          const lang = attrs["xml:lang"];
          const cls = tag === "l" ? ' class="verse"' : "";
          htmlBuf += `<${html}${lang ? ` lang="${escapeHtml(lang)}"` : ""}${cls}>`;
        }
      },

      ontext(text) {
        if (inHeader) {
          if (capture) captureBuf += text;
          return;
        }
        if (!inBody) return;
        if (noteDepth > 0) {
          noteBuf += text;
          return;
        }
        if (dropDepth > 0) return;

        htmlBuf += escapeHtml(text);
        plainBuf += text;
      },

      onclosetag(name) {
        const tag = name.toLowerCase();

        if (tag === "teiheader") {
          inHeader = false;
          capture = null;
          return;
        }
        if (tag === "body") {
          flush();
          inBody = false;
          return;
        }

        if (inHeader) {
          if (capture) {
            const v = captureBuf.replace(/\s+/g, " ").trim();
            if (v) {
              if (capture === "title" && !meta.title) meta.title = v;
              else if (capture === "sourceTitle" && !meta.sourceTitle) meta.sourceTitle = v;
              else if (capture === "translator" && !meta.translator) meta.translator = v;
              else if (capture === "editor" && !meta.editor) meta.editor = v;
            }
            capture = null;
            captureBuf = "";
          }
          return;
        }

        if (!inBody) return;

        if (tag === "note") {
          noteDepth--;
          if (noteDepth === 0) {
            const text = noteBuf.replace(/\s+/g, " ").trim();
            if (text) {
              const idx = notes.length + 1;
              notes.push({ idx, text });
              // O marcador entra no html, mas não no plain: a nota é do tradutor,
              // não de Platão, e não deve poluir a busca.
              // `data-nontext` faz a ancoragem de destaques ignorar o numeral —
              // senão um destaque se deslocaria conforme as notas do tradutor.
              htmlBuf += `<sup class="noteref" data-nontext data-note="${idx}">${idx}</sup>`;
            }
          }
          return;
        }
        if (noteDepth > 0) return;

        if (DROP_CONTENT.has(tag)) {
          dropDepth--;
          return;
        }
        if (dropDepth > 0) return;

        if (tag === "said") {
          flush();
          speakerStack.pop();
          return;
        }
        if (tag === "head") {
          htmlBuf += "</h3>";
          flush();
          return;
        }
        if (tag === "p") {
          htmlBuf += " ";
          plainBuf += " ";
          return;
        }

        const html = INLINE_TAGS[tag];
        if (html) htmlBuf += `</${html}>`;
      },
    },
    { xmlMode: true, decodeEntities: true },
  );

  parser.write(xml);
  parser.end();
  flush();

  return { ...meta, blocks };
}

/** Referências Stephanus distintas, na ordem em que aparecem. */
export function sectionRefs(work: ParsedWork): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const b of work.blocks) {
    if (b.stephanus && !seen.has(b.stephanus)) {
      seen.add(b.stephanus);
      out.push(b.stephanus);
    }
  }
  return out;
}
