import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api.ts";
import { ThemeToggle, SearchIcon } from "../components/TopBar.tsx";
import type { WorkSummary } from "@shared/types.ts";

const TETRALOGIES: Record<number, string> = {
  1: "I · O julgamento de Sócrates",
  2: "II · Linguagem e conhecimento",
  3: "III · Dialética, prazer e amor",
  4: "IV · Alcibíades",
  5: "V · Virtudes socráticas",
  6: "VI · Contra os sofistas",
  7: "VII · Beleza e inspiração",
  8: "VIII · A cidade e o cosmos",
  9: "IX · A lei",
};

const AUTHENTICITY_LABEL: Record<string, string> = {
  genuine: "",
  disputed: "atribuição duvidosa",
  spurious: "considerado espúrio",
};

/** Normaliza para busca de títulos: sem acentos, minúsculo. */
const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();

function Cover({ work }: { work: WorkSummary }) {
  return (
    <img
      src={`/covers/${work.slug}.svg`}
      alt={`Capa de ${work.titlePt}`}
      loading="lazy"
      className="aspect-[2/3] w-full rounded-[3px] object-cover shadow-[var(--shadow)] transition duration-200 group-hover:-translate-y-1 group-hover:shadow-lg"
    />
  );
}

function WorkCard({ work }: { work: WorkSummary }) {
  const pct = Math.round(work.pct * 100);
  const note = AUTHENTICITY_LABEL[work.authenticity];

  return (
    <Link to={`/ler/${work.slug}`} className="group block focus:outline-none">
      <div className="relative">
        <Cover work={work} />
        {work.status === "done" && (
          <span className="absolute bottom-1.5 left-1.5 rounded-[3px] bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
            CONCLUÍDO
          </span>
        )}
      </div>

      <h3 className="mt-2.5 truncate text-[13px] font-semibold text-[var(--ink)] group-focus-visible:underline">
        {work.titlePt}
      </h3>

      <div className="mt-0.5 flex items-baseline gap-1.5 text-[11px] text-[var(--ink-faint)]">
        {work.status !== "done" && <span>{pct}%</span>}
        {work.annotationCount > 0 && (
          <span title={`${work.annotationCount} destaques`}>
            · {work.annotationCount} ✎
          </span>
        )}
        <span className="ml-auto tabular-nums">{work.sectionCount}§</span>
      </div>

      {note && (
        <div className="mt-0.5 text-[10px] italic text-[var(--ink-faint)]">{note}</div>
      )}
    </Link>
  );
}

export default function Library() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["library"],
    queryFn: api.library,
  });
  const [filter, setFilter] = useState("");
  const [showSpurious, setShowSpurious] = useState(true);
  const [grouped, setGrouped] = useState(true);
  const navigate = useNavigate();

  const works = data?.works ?? [];

  const visible = useMemo(() => {
    const q = fold(filter.trim());
    return works.filter((w) => {
      if (!showSpurious && w.authenticity === "spurious") return false;
      if (!q) return true;
      return (
        fold(w.titlePt).includes(q) ||
        fold(w.titleEn).includes(q) ||
        fold(w.titleGrc).includes(q)
      );
    });
  }, [works, filter, showSpurious]);

  const groups = useMemo(() => {
    const map = new Map<number, WorkSummary[]>();
    for (const w of visible) {
      const list = map.get(w.tetralogy) ?? [];
      list.push(w);
      map.set(w.tetralogy, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [visible]);

  return (
    <div className="mx-auto max-w-[1500px] px-6 pb-24 pt-5">
      {/* ------------------------------------------------------------ cabeçalho */}
      <header className="sticky top-0 z-20 -mx-6 mb-8 border-b border-[var(--rule)] bg-[var(--paper)]/92 px-6 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-faint)]">
              <SearchIcon />
            </span>
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filter.trim()) {
                  navigate(`/busca?q=${encodeURIComponent(filter.trim())}`);
                }
              }}
              placeholder={`Filtrar ${works.length} diálogos — ou Enter para buscar no texto`}
              className="w-full rounded-lg border border-transparent bg-[var(--paper-raised)] py-2 pl-10 pr-3 text-sm text-[var(--ink)] shadow-sm outline-none transition placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)]/40"
            />
          </div>

          <button
            type="button"
            onClick={() => setGrouped((g) => !g)}
            className="rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/50"
            title="Alternar entre agrupar por tetralogia e listagem contínua"
          >
            {grouped ? "Tetralogias" : "Contínuo"}
          </button>
          <button
            type="button"
            onClick={() => setShowSpurious((s) => !s)}
            className="rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/50"
            title="Ocultar as obras que a crítica considera espúrias"
          >
            {showSpurious ? "Todas" : "Só autênticas"}
          </button>
          <ThemeToggle />
        </div>
      </header>

      <div className="mb-7">
        <h1 className="font-[family-name:var(--font-greek)] text-3xl text-[var(--ink)]">
          ΠΛΑΤΩΝ
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          O corpus completo em grego, inglês e português, alinhado pela paginação Stephanus.
        </p>
      </div>

      {isLoading && <p className="text-sm text-[var(--ink-faint)]">Carregando o corpus…</p>}
      {error && (
        <p className="text-sm text-[var(--accent)]">
          Não consegui falar com o servidor. Ele está rodando em :5178?
        </p>
      )}

      {!isLoading && visible.length === 0 && (
        <p className="text-sm text-[var(--ink-faint)]">
          Nenhum diálogo com “{filter}”.
        </p>
      )}

      {grouped ? (
        /* Cada tetralogia tem exatamente quatro obras, então uma grade de
           largura total deixaria dois terços da tela vazios. A coluna fica
           estreita de propósito — rótulo à esquerda, as quatro capas ao lado —
           para que o espaço em branco leia como composição e não como falha. */
        <div className="mx-auto max-w-[830px] space-y-7">
          {groups.map(([tetralogy, items]) => (
            <section key={tetralogy} className="sm:flex sm:gap-7">
              <h2 className="mb-3 shrink-0 text-[11px] font-semibold uppercase leading-snug tracking-[0.14em] text-[var(--ink-faint)] sm:mb-0 sm:w-[124px] sm:pt-1 sm:text-right">
                {TETRALOGIES[tetralogy]}
              </h2>
              <div className="min-w-0 flex-1 border-t border-[var(--rule)] pt-4 sm:border-l sm:border-t-0 sm:pl-7 sm:pt-0">
                <Grid works={items} />
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Grid works={visible} />
      )}
    </div>
  );
}

function Grid({ works }: { works: WorkSummary[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(118px,132px))] justify-start gap-x-5 gap-y-7">
      {works.map((w) => (
        <WorkCard key={w.slug} work={w} />
      ))}
    </div>
  );
}
