import type {
  Annotation, SearchResult, Section, WorkSummary,
} from "@shared/types.ts";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error((detail as any).error ?? `Falha na requisição (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export interface TextWindow {
  sections: Section[];
  total: number;
  from: number;
  hasMore: boolean;
}

export interface WorkDetail {
  work: WorkSummary;
  parts: Array<{ part: string; seq: number; first: string }>;
}

export type AnnotationWithSeq = Annotation & { sectionSeq: number };

export const api = {
  library: () => req<{ works: WorkSummary[] }>("/library"),

  work: (slug: string) => req<WorkDetail>(`/works/${slug}`),

  text: (slug: string, langs: string[], from: number, limit: number) =>
    req<TextWindow>(
      `/works/${slug}/text?editions=${langs.join(",")}&from=${from}&limit=${limit}`,
    ),

  locate: (slug: string, stephanus: string) =>
    req<{ id: number; seq: number; stephanus: string }>(
      `/works/${slug}/locate?stephanus=${encodeURIComponent(stephanus)}`,
    ),

  search: (q: string, opts: { lang?: string; work?: string; limit?: number } = {}) => {
    const p = new URLSearchParams({ q });
    if (opts.lang) p.set("lang", opts.lang);
    if (opts.work) p.set("work", opts.work);
    if (opts.limit) p.set("limit", String(opts.limit));
    return req<SearchResult>(`/search?${p}`);
  },

  annotations: (workSlug?: string) =>
    req<{ annotations: AnnotationWithSeq[] }>(
      `/annotations${workSlug ? `?work=${workSlug}` : ""}`,
    ),

  createAnnotation: (body: {
    sectionId: number;
    editionId: number;
    anchorStart: number;
    anchorEnd: number;
    quote: string;
    color: string;
    note?: string | null;
  }) => req<AnnotationWithSeq>("/annotations", { method: "POST", body: JSON.stringify(body) }),

  updateAnnotation: (id: number, body: { color?: string; note?: string | null }) =>
    req<AnnotationWithSeq>(`/annotations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteAnnotation: (id: number) =>
    req<{ ok: true }>(`/annotations/${id}`, { method: "DELETE" }),

  saveReadingState: (
    slug: string,
    body: { pct: number; editionId?: number; lastSectionId?: number; status?: string },
  ) => req<{ ok: true }>(`/reading-state/${slug}`, { method: "PUT", body: JSON.stringify(body) }),
};
