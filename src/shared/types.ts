/** Tipos compartilhados entre a API e o leitor. */

export type Lang = "grc" | "eng" | "por";
export type Authenticity = "genuine" | "disputed" | "spurious";
export type ReadStatus = "unread" | "reading" | "done";

export interface Note {
  idx: number;
  text: string;
}

export interface EditionInfo {
  id: number;
  /** Identifica a edição, não o idioma: `burnet`, `loeb`, `nunes`, `ia`. */
  slug: string;
  lang: Lang;
  label: string;
  translator: string | null;
  editor: string | null;
  license: string;
  /** Texto gerado por modelo de linguagem, não por tradutor humano. */
  generated: boolean;
  seq: number;
}

export interface WorkSummary {
  id: number;
  slug: string;
  tlg: string;
  titleGrc: string;
  titleEn: string;
  titlePt: string;
  tetralogy: number;
  authenticity: Authenticity;
  sectionCount: number;
  stephanusFirst: string | null;
  stephanusLast: string | null;
  editions: EditionInfo[];
  pct: number;
  status: ReadStatus;
  annotationCount: number;
}

export interface Block {
  id: number;
  editionId: number;
  /** Slug da edição a que este bloco pertence. */
  edition: string;
  lang: Lang;
  seq: number;
  speaker: string | null;
  html: string;
  plain: string;
  notes: Note[];
  /**
   * O limite desta seção foi estimado, não lido. Só ocorre no português, cuja
   * ancoragem vem de OCR da marginália: onde o marcador impresso não era
   * legível, a posição foi interpolada entre os vizinhos.
   */
  approx: boolean;
}

export interface Section {
  id: number;
  stephanus: string;
  page: number | null;
  letter: string | null;
  part: string | null;
  seq: number;
  /**
   * Blocos por SLUG DE EDIÇÃO, não por idioma — desde que existe mais de uma
   * tradução em português, o idioma deixou de identificar uma coluna.
   * Uma edição pode faltar: há lacunas reais nas fontes.
   */
  texts: Record<string, Block[]>;
}

export interface TextPage {
  work: WorkSummary;
  sections: Section[];
  total: number;
  from: number;
  hasMore: boolean;
}

export interface Annotation {
  id: number;
  sectionId: number;
  editionId: number;
  edition: string;
  lang: Lang;
  stephanus: string;
  workSlug: string;
  workTitle: string;
  anchorStart: number;
  anchorEnd: number;
  quote: string;
  color: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SearchHit {
  workSlug: string;
  workTitle: string;
  stephanus: string;
  sectionId: number;
  sectionSeq: number;
  edition: string;
  lang: Lang;
  speaker: string | null;
  snippet: string;
  ranges: Array<[number, number]>;
}

export interface SearchResult {
  query: string;
  total: number;
  hits: SearchHit[];
}

export const HIGHLIGHT_COLORS = [
  { id: "yellow", label: "Amarelo", hex: "#f6d365" },
  { id: "green", label: "Verde", hex: "#a5d6a7" },
  { id: "blue", label: "Azul", hex: "#90caf9" },
  { id: "pink", label: "Rosa", hex: "#f48fb1" },
  { id: "purple", label: "Roxo", hex: "#ce93d8" },
] as const;
