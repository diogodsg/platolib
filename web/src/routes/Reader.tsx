import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, type AnnotationWithSeq } from "../lib/api.ts";
import { readSelection, offsetAtPoint } from "../lib/offsets.ts";
import { paint, clear, supportsHighlights, type PaintSpan } from "../lib/highlights.ts";
import { SectionView, columnKey, htmlLang, langFont } from "../components/SectionView.tsx";
import { EditionHeader, attribution } from "../components/EditionHeader.tsx";
import { SelectionToolbar, type PendingSelection } from "../components/SelectionToolbar.tsx";
import { AnnotationSidebar } from "../components/AnnotationSidebar.tsx";
import { ThemeToggle, SearchIcon } from "../components/TopBar.tsx";
import type { EditionInfo } from "@shared/types.ts";

const PAGE = 50;

/** Rótulo curto de cada edição no seletor de colunas. */
const EDITION_CHIP: Record<string, string> = {
  burnet: "Ἑλλ",
  loeb: "Eng",
  nunes: "Nunes",
  ia: "IA",
};

const chip = (e: EditionInfo) =>
  EDITION_CHIP[e.slug] ?? attribution(e).split(" ").at(-1) ?? e.slug;

/**
 * Quais colunas exibir, a partir do parâmetro `ed` da URL.
 *
 * Trabalha com SLUGS de edição, não idiomas: com duas traduções em português,
 * o idioma deixou de identificar uma coluna.
 */
function parseEditions(raw: string | null, available: EditionInfo[]): EditionInfo[] {
  const order = [...available].sort((a, b) => a.seq - b.seq || a.slug.localeCompare(b.slug));
  const wanted = (raw ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const usable = order.filter((e) => wanted.includes(e.slug));
  if (usable.length) return usable;
  // Padrão: a tradução portuguesa humana, senão a primeira que existir.
  const fallback = order.find((e) => e.slug === "nunes") ?? order[0];
  return fallback ? [fallback] : [];
}

export default function Reader() {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const workQueryEarly = useQuery({ queryKey: ["work", slug], queryFn: () => api.work(slug) });
  const available = useMemo<EditionInfo[]>(
    () =>
      [...(workQueryEarly.data?.work.editions ?? [])].sort(
        (a, b) => a.seq - b.seq || a.slug.localeCompare(b.slug),
      ),
    [workQueryEarly.data],
  );
  const shown = useMemo(
    () => parseEditions(params.get("ed"), available),
    [params, available],
  );
  const shownSlugs = useMemo(() => shown.map((e) => e.slug), [shown]);

  const toggleEdition = (slugToToggle: string) => {
    const on = shownSlugs.includes(slugToToggle);
    const next = available
      .filter((e) => (e.slug === slugToToggle ? !on : shownSlugs.includes(e.slug)))
      .map((e) => e.slug);
    if (next.length === 0) return; // ao menos uma coluna
    setParams((p) => {
      p.set("ed", next.join(","));
      p.delete("de");
      return p;
    });
  };

  const [pending, setPending] = useState<PendingSelection | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [noteFor, setNoteFor] = useState<AnnotationWithSeq | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [jump, setJump] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const roots = useRef(new Map<string, HTMLElement>());
  const pendingScrollTo = useRef<number | null>(null);

  // ------------------------------------------------------------------- dados

  const workQuery = workQueryEarly;

  const startFrom = Number(params.get("de") ?? 0) || 0;

  const textQuery = useInfiniteQuery({
    queryKey: ["text", slug, shownSlugs.join(","), startFrom],
    queryFn: ({ pageParam }) => api.text(slug, shownSlugs, pageParam, PAGE),
    initialPageParam: startFrom,
    getNextPageParam: (last) => (last.hasMore ? last.from + last.sections.length : undefined),
  });

  const annotationsQuery = useQuery({
    queryKey: ["annotations", slug],
    queryFn: () => api.annotations(slug),
  });

  const sections = useMemo(
    () => textQuery.data?.pages.flatMap((p) => p.sections) ?? [],
    [textQuery.data],
  );
  const annotations = annotationsQuery.data?.annotations ?? [];
  const work = workQuery.data?.work;
  const total = textQuery.data?.pages[0]?.total ?? 0;

  const editionBySlug = useMemo(() => {
    const map = new Map<string, EditionInfo>();
    for (const e of available) map.set(e.slug, e);
    return map;
  }, [available]);

  // -------------------------------------------------------------- anotações

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["annotations", slug] });
    qc.invalidateQueries({ queryKey: ["library"] });
  };

  const createMutation = useMutation({
    mutationFn: api.createAnnotation,
    onSuccess: (created) => {
      invalidate();
      setActiveId(created.id);
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, ...body }: { id: number; color?: string; note?: string | null }) =>
      api.updateAnnotation(id, body),
    onSuccess: invalidate,
  });
  const deleteMutation = useMutation({
    mutationFn: api.deleteAnnotation,
    onSuccess: () => {
      invalidate();
      setActiveId(null);
    },
  });

  // ------------------------------------------------------------------ pintura

  const registerRoot = useCallback((key: string, el: HTMLElement | null) => {
    if (el) roots.current.set(key, el);
    else roots.current.delete(key);
  }, []);

  useEffect(() => {
    const byColumn = new Map<string, PaintSpan[]>();
    for (const a of annotations) {
      const key = columnKey(a.sectionId, a.edition);
      const list = byColumn.get(key) ?? [];
      list.push({ id: a.id, start: a.anchorStart, end: a.anchorEnd, color: a.color });
      byColumn.set(key, list);
    }
    paint(roots.current, byColumn, activeId);
  }, [annotations, sections, activeId, shownSlugs]);

  useEffect(() => clear, []);

  // --------------------------------------------------------------- seleção

  const handleSelection = useCallback(() => {
    for (const [key, root] of roots.current) {
      const span = readSelection(root);
      if (!span) continue;
      const [sectionId, editionSlug] = key.split(":") as [string, string];
      const ed = editionBySlug.get(editionSlug);
      if (!ed) return;
      setPending({
        sectionId: Number(sectionId),
        editionId: ed.id,
        lang: ed.lang,
        start: span.start,
        end: span.end,
        quote: span.quote,
        x: span.rect.left + span.rect.width / 2,
        y: span.rect.top,
      });
      return;
    }
    setPending(null);
  }, [editionBySlug]);

  useEffect(() => {
    const onUp = () => setTimeout(handleSelection, 0);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("touchend", onUp);
    };
  }, [handleSelection]);

  /** Clique fora de uma seleção: descobre se caiu sobre um destaque existente. */
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (window.getSelection()?.isCollapsed === false) return;
      for (const [key, root] of roots.current) {
        if (!root.contains(e.target as Node)) continue;
        const at = offsetAtPoint(root, e.clientX, e.clientY);
        if (at === null) return;
        const [sectionId, editionSlug] = key.split(":") as [string, string];
        const hit = annotations.find(
          (a) =>
            a.sectionId === Number(sectionId) &&
            a.edition === editionSlug &&
            at >= a.anchorStart &&
            at < a.anchorEnd,
        );
        setActiveId(hit?.id ?? null);
        return;
      }
    },
    [annotations],
  );

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const createHighlight = (color: string, note?: string) => {
    if (!pending) return;
    createMutation.mutate({
      sectionId: pending.sectionId,
      editionId: pending.editionId,
      anchorStart: pending.start,
      anchorEnd: pending.end,
      quote: pending.quote,
      color,
      note: note ?? null,
    });
    window.getSelection()?.removeAllRanges();
    setPending(null);
  };

  const copyWithCitation = () => {
    if (!pending || !work) return;
    const section = sections.find((s) => s.id === pending.sectionId);
    const cite = `${work.titlePt} ${section?.stephanus ?? ""}`.trim();
    navigator.clipboard
      .writeText(`“${pending.quote}” (${cite})`)
      .then(() => flash("Copiado com a referência"))
      .catch(() => flash("Não consegui copiar"));
    setPending(null);
  };

  // ------------------------------------------------------------ navegação

  const goToSection = useCallback(
    async (sectionSeq: number, sectionId: number) => {
      const loaded = sections.some((s) => s.id === sectionId);
      if (loaded) {
        document.getElementById(`s-${sectionId}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        return;
      }
      // Fora da janela carregada: recarrega a partir de um pouco antes.
      pendingScrollTo.current = sectionId;
      const from = Math.max(0, sectionSeq - 5);
      setParams((p) => {
        p.set("de", String(from));
        return p;
      });
    },
    [sections, setParams],
  );

  useEffect(() => {
    if (pendingScrollTo.current === null) return;
    const id = pendingScrollTo.current;
    if (!sections.some((s) => s.id === id)) return;
    pendingScrollTo.current = null;
    requestAnimationFrame(() => {
      document.getElementById(`s-${id}`)?.scrollIntoView({ block: "center" });
    });
  }, [sections]);

  const doJump = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = jump.trim();
    if (!ref) return;
    try {
      const found = await api.locate(slug, ref);
      await goToSection(found.seq, found.id);
      setJump("");
    } catch {
      flash(`“${ref}” não existe nesta obra`);
    }
  };

  // ----------------------------------------------------- progresso e scroll

  const saveProgress = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el || !total) return;

    if (
      el.scrollHeight - el.scrollTop - el.clientHeight < 900 &&
      textQuery.hasNextPage &&
      !textQuery.isFetchingNextPage
    ) {
      textQuery.fetchNextPage();
    }

    if (saveProgress.current) clearTimeout(saveProgress.current);
    saveProgress.current = setTimeout(() => {
      // Progresso pela seção mais alta ainda visível, não por pixels: assim ele
      // significa a mesma coisa em qualquer largura de tela ou modo de leitura.
      const top = el.getBoundingClientRect().top + 80;
      let current = sections[0];
      for (const s of sections) {
        const node = document.getElementById(`s-${s.id}`);
        if (node && node.getBoundingClientRect().top <= top) current = s;
      }
      if (!current) return;
      const pct = total > 1 ? current.seq / (total - 1) : 1;
      api
        .saveReadingState(slug, {
          pct,
          lastSectionId: current.id,
          editionId: shown[0]?.id,
        })
        .then(() => qc.invalidateQueries({ queryKey: ["library"] }))
        .catch(() => {});
    }, 900);
  };

  // ----------------------------------------------------------------- atalhos

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPending(null);
        setActiveId(null);
        setNoteFor(null);
      }
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (e.key === "p") toggleEdition("burnet");
      if (e.key === "b") setSidebarOpen((s) => !s);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shownSlugs, available, setParams]);

  // -------------------------------------------------------------------- view

  if (workQuery.isError) {
    return (
      <div className="grid h-full place-items-center">
        <div className="text-center">
          <p className="text-[var(--ink-soft)]">Diálogo não encontrado.</p>
          <Link to="/" className="mt-2 inline-block text-sm text-[var(--accent)] underline">
            Voltar à biblioteca
          </Link>
        </div>
      </div>
    );
  }

  const pctRead = Math.round((work?.pct ?? 0) * 100);

  return (
    <div className="flex h-full flex-col">
      {/* ---------------------------------------------------------- cabeçalho */}
      <header className="z-30 flex items-center gap-3 border-b border-[var(--rule)] bg-[var(--paper-raised)] px-3 py-2">
        <Link
          to="/"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/50 hover:text-[var(--ink)]"
          title="Biblioteca"
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>

        <button
          type="button"
          onClick={() => setSidebarOpen((s) => !s)}
          className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/50 hover:text-[var(--ink)]"
          title="Destaques e notas (B)"
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M6 4h12v17l-6-4-6 4Z" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold text-[var(--ink)]">
            {work?.titlePt ?? "…"}
          </h1>
          <p className="truncate text-[11px] text-[var(--ink-faint)]">
            {work?.titleGrc} · {work?.stephanusFirst}–{work?.stephanusLast} · {pctRead}%
          </p>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <form onSubmit={doJump} className="relative hidden sm:block">
            <input
              value={jump}
              onChange={(e) => setJump(e.target.value)}
              placeholder="ir a 514a"
              className="w-28 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-xs text-[var(--ink)] outline-none transition placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)]/50 focus:w-32"
            />
          </form>

          <div className="flex rounded-lg border border-[var(--rule)] p-0.5 text-[11px]">
            {available.map((e) => (
              <button
                key={e.slug}
                type="button"
                onClick={() => toggleEdition(e.slug)}
                className={`rounded-md px-2 py-1 transition ${
                  shownSlugs.includes(e.slug)
                    ? "bg-[var(--rule)] text-[var(--ink)]"
                    : "text-[var(--ink-faint)] hover:text-[var(--ink-soft)]"
                }`}
                title={`${attribution(e)}${e.generated ? " (gerada por IA)" : ""}`}
              >
                {chip(e)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate(`/busca?q=&obra=${slug}`)}
            className="grid size-9 place-items-center rounded-lg text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/50 hover:text-[var(--ink)]"
            title="Buscar no acervo"
          >
            <SearchIcon />
          </button>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ----------------------------------------------------------- sidebar */}
        {sidebarOpen && (
          <aside className="hidden w-[268px] shrink-0 border-r border-[var(--rule)] bg-[var(--paper-raised)] md:block">
            <AnnotationSidebar
              annotations={annotations}
              activeId={activeId}
              onGoTo={(a) => {
                setActiveId(a.id);
                goToSection(a.sectionSeq, a.sectionId);
              }}
              onDelete={(id) => deleteMutation.mutate(id)}
              onEditNote={(a) => {
                setNoteFor(a);
                setNoteDraft(a.note ?? "");
              }}
              onRecolor={(id, color) => updateMutation.mutate({ id, color })}
            />
          </aside>
        )}

        {/* -------------------------------------------------------------- texto */}
        <div
          ref={scrollRef}
          onScroll={onScroll}
          onClick={handleClick}
          className="thin-scroll min-w-0 flex-1 overflow-y-auto"
        >
          <div
            className={`mx-auto px-6 py-10 xl:pl-20 ${
              shown.length >= 4
                ? "max-w-[2200px]"
                : shown.length === 3
                  ? "max-w-[1800px]"
                  : shown.length === 2
                    ? "max-w-[1400px]"
                    : "max-w-[680px]"
            }`}
          >
            {textQuery.isLoading && (
              <p className="text-sm text-[var(--ink-faint)]">Carregando o texto…</p>
            )}

            {!supportsHighlights() && (
              <p className="mb-6 rounded-lg border border-[var(--rule)] px-3 py-2 text-xs text-[var(--ink-soft)]">
                Este navegador não suporta a API de destaques do CSS. As anotações são
                salvas, mas não ficam pintadas no texto.
              </p>
            )}

            {startFrom > 0 && (
              <button
                type="button"
                onClick={() => setParams((p) => {
                  p.delete("de");
                  return p;
                })}
                className="mb-6 text-xs text-[var(--accent)] underline"
              >
                ↑ voltar ao início do diálogo
              </button>
            )}

            {sections.length > 0 && <EditionHeader editions={shown} />}

            {sections.map((s) => (
              <SectionView
                key={s.id}
                section={s}
                editions={shown}
                register={registerRoot}
                onNoteClick={(text) => flash(text)}
              />
            ))}

            {textQuery.isFetchingNextPage && (
              <p className="py-6 text-center text-xs text-[var(--ink-faint)]">
                carregando mais…
              </p>
            )}
            {!textQuery.hasNextPage && sections.length > 0 && (
              <p className="py-10 text-center font-[family-name:var(--font-greek)] text-sm text-[var(--ink-faint)]">
                τέλος
              </p>
            )}
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------- flutuantes */}
      {pending && (
        <SelectionToolbar
          selection={pending}
          onHighlight={(color) => createHighlight(color)}
          onNote={() => {
            createHighlight("yellow");
            flash("Destaque criado — use “+ nota” na barra lateral");
          }}
          onCopy={copyWithCitation}
          onDismiss={() => {
            setPending(null);
            window.getSelection()?.removeAllRanges();
          }}
        />
      )}

      {noteFor && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-4"
          onClick={() => setNoteFor(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[var(--rule)] bg-[var(--paper-raised)] p-4 shadow-[var(--shadow)]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-1 text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
              {noteFor.workTitle} {noteFor.stephanus}
            </p>
            <blockquote
              lang={htmlLang(noteFor.lang)}
              className={`mb-3 max-h-24 overflow-y-auto border-l-2 border-[var(--rule)] pl-3 text-[13px] leading-snug text-[var(--ink-soft)] ${langFont(noteFor.lang)}`}
            >
              {noteFor.quote}
            </blockquote>
            <textarea
              autoFocus
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={5}
              placeholder="Sua nota…"
              className="w-full resize-y rounded-lg border border-[var(--rule)] bg-[var(--paper)] p-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]/50"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteFor(null)}
                className="rounded-lg px-3 py-1.5 text-xs text-[var(--ink-soft)] hover:bg-[var(--rule)]/50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  updateMutation.mutate({ id: noteFor.id, note: noteDraft.trim() || null });
                  setNoteFor(null);
                }}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white"
              >
                Salvar nota
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 max-w-lg -translate-x-1/2 rounded-lg border border-[var(--rule)] bg-[var(--paper-raised)] px-4 py-2.5 text-[13px] leading-snug text-[var(--ink)] shadow-[var(--shadow)]">
          {toast}
        </div>
      )}
    </div>
  );
}
