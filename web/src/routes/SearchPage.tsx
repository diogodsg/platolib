import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api.ts";
import { ThemeToggle, SearchIcon } from "../components/TopBar.tsx";
import type { SearchHit } from "@shared/types.ts";

/** Aplica as faixas devolvidas pela API sobre o trecho, sem usar innerHTML. */
function Snippet({ hit }: { hit: SearchHit }) {
  const { snippet, ranges } = hit;
  if (ranges.length === 0) return <>{snippet}</>;

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach(([start, end], i) => {
    const s = Math.max(0, Math.min(start, snippet.length));
    const e = Math.max(s, Math.min(end, snippet.length));
    if (s > cursor) parts.push(snippet.slice(cursor, s));
    parts.push(
      <mark key={i} className="rounded-sm bg-[var(--accent)]/18 px-0.5 text-[var(--ink)]">
        {snippet.slice(s, e)}
      </mark>,
    );
    cursor = e;
  });
  if (cursor < snippet.length) parts.push(snippet.slice(cursor));
  return <>{parts}</>;
}

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get("q") ?? "";
  const lang = params.get("lang") ?? "";
  const work = params.get("obra") ?? "";
  const [draft, setDraft] = useState(q);

  useEffect(() => setDraft(q), [q]);

  const results = useQuery({
    queryKey: ["search", q, lang, work],
    queryFn: () => api.search(q, { lang: lang || undefined, work: work || undefined, limit: 80 }),
    enabled: q.trim().length > 0,
  });

  const library = useQuery({ queryKey: ["library"], queryFn: api.library });

  const setParam = (key: string, value: string) =>
    setParams((p) => {
      if (value) p.set(key, value);
      else p.delete(key);
      return p;
    });

  const goToHit = async (hit: SearchHit) => {
    const from = Math.max(0, hit.sectionSeq - 3);
    navigate(`/ler/${hit.workSlug}?ed=${hit.lang}&de=${from}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-5">
      <header className="sticky top-0 z-20 -mx-6 mb-6 border-b border-[var(--rule)] bg-[var(--paper)]/92 px-6 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/50"
            title="Biblioteca"
          >
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>

          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setParam("q", draft.trim());
            }}
          >
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-faint)]">
              <SearchIcon />
            </span>
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Buscar no corpus — acentos gregos são opcionais"
              className="w-full rounded-lg border border-transparent bg-[var(--paper-raised)] py-2 pl-10 pr-3 text-sm text-[var(--ink)] shadow-sm outline-none transition placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)]/40"
            />
          </form>
          <ThemeToggle />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          {[
            { v: "", l: "Todas" },
            { v: "grc", l: "Grego" },
            { v: "eng", l: "Inglês" },
            { v: "por", l: "Português" },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => setParam("lang", o.v)}
              className={`rounded-md px-2 py-1 transition ${
                lang === o.v
                  ? "bg-[var(--rule)] text-[var(--ink)]"
                  : "text-[var(--ink-faint)] hover:text-[var(--ink-soft)]"
              }`}
            >
              {o.l}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-[var(--rule)]" />
          <select
            value={work}
            onChange={(e) => setParam("obra", e.target.value)}
            className="rounded-md bg-transparent px-1.5 py-1 text-[11px] text-[var(--ink-soft)] outline-none"
          >
            <option value="">Todos os diálogos</option>
            {library.data?.works.map((w) => (
              <option key={w.slug} value={w.slug}>
                {w.titlePt}
              </option>
            ))}
          </select>
        </div>
      </header>

      {!q.trim() && (
        <p className="text-sm leading-relaxed text-[var(--ink-faint)]">
          Busca em todos os 36 diálogos, em grego, inglês e português. Os acentos
          politônicos são opcionais:{" "}
          <span className="font-[family-name:var(--font-greek)]">ψυχη</span> sem
          acento nenhum encontra <span className="font-[family-name:var(--font-greek)]">ψυχή</span>.
        </p>
      )}

      {results.isLoading && <p className="text-sm text-[var(--ink-faint)]">Buscando…</p>}

      {results.data && (
        <>
          <p className="mb-4 text-xs text-[var(--ink-faint)]">
            {results.data.total === 0
              ? "Nada encontrado."
              : `${results.data.total} ocorrências${
                  results.data.total > results.data.hits.length
                    ? ` — mostrando as ${results.data.hits.length} melhores`
                    : ""
                }`}
          </p>

          <ul className="space-y-1">
            {results.data.hits.map((hit, i) => (
              <li key={`${hit.sectionId}-${hit.lang}-${i}`}>
                <button
                  type="button"
                  onClick={() => goToHit(hit)}
                  className="block w-full rounded-lg px-3 py-2.5 text-left transition hover:bg-[var(--rule)]/30"
                >
                  <span className="mb-1 flex items-baseline gap-2 text-[11px] text-[var(--ink-faint)]">
                    <span className="font-semibold text-[var(--ink-soft)]">
                      {hit.workTitle}
                    </span>
                    <span className="tabular-nums">{hit.stephanus}</span>
                    <span className="opacity-70">
                      {hit.lang === "grc" ? "grego" : hit.lang === "por" ? "português" : "inglês"}
                    </span>
                  </span>
                  <span
                    lang={hit.lang === "grc" ? "grc" : hit.lang === "por" ? "pt-BR" : "en"}
                    className={`block text-[14px] leading-relaxed text-[var(--ink)] ${
                      hit.lang === "grc"
                        ? "font-[family-name:var(--font-greek)]"
                        : "font-[family-name:var(--font-serif)]"
                    }`}
                  >
                    <Snippet hit={hit} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
