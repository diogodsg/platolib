import { useMemo, useState } from "react";
import { HIGHLIGHT_COLORS } from "@shared/types.ts";
import type { AnnotationWithSeq } from "../lib/api.ts";

const COLOR_HEX = Object.fromEntries(HIGHLIGHT_COLORS.map((c) => [c.id, c.hex]));

interface Props {
  annotations: AnnotationWithSeq[];
  activeId: number | null;
  onGoTo: (a: AnnotationWithSeq) => void;
  onDelete: (id: number) => void;
  onEditNote: (a: AnnotationWithSeq) => void;
  onRecolor: (id: number, color: string) => void;
}

type Filter = "all" | "notes";

export function AnnotationSidebar({
  annotations, activeId, onGoTo, onDelete, onEditNote, onRecolor,
}: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [menuFor, setMenuFor] = useState<number | null>(null);

  const items = useMemo(
    () =>
      filter === "notes" ? annotations.filter((a) => a.note?.trim()) : annotations,
    [annotations, filter],
  );

  const noteCount = annotations.filter((a) => a.note?.trim()).length;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-[var(--rule)] px-3 py-2.5 text-[11px] text-[var(--ink-faint)]">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded px-2 py-1 transition ${filter === "all" ? "bg-[var(--rule)]/60 text-[var(--ink)]" : "hover:text-[var(--ink-soft)]"}`}
        >
          {annotations.length} destaques
        </button>
        <button
          type="button"
          onClick={() => setFilter("notes")}
          className={`rounded px-2 py-1 transition ${filter === "notes" ? "bg-[var(--rule)]/60 text-[var(--ink)]" : "hover:text-[var(--ink-soft)]"}`}
        >
          {noteCount} notas
        </button>
      </div>

      <div className="thin-scroll flex-1 overflow-y-auto">
        {items.length === 0 && (
          <p className="px-3 py-6 text-[13px] leading-relaxed text-[var(--ink-faint)]">
            {filter === "notes"
              ? "Nenhuma nota ainda."
              : "Selecione um trecho do texto para destacar."}
          </p>
        )}

        <ul>
          {items.map((a) => (
            <li
              key={a.id}
              className={`group relative border-b border-[var(--rule)]/60 px-3 py-2.5 transition ${
                activeId === a.id ? "bg-[var(--rule)]/35" : "hover:bg-[var(--rule)]/20"
              }`}
            >
              <button
                type="button"
                onClick={() => onGoTo(a)}
                className="block w-full text-left"
              >
                <span className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: COLOR_HEX[a.color] ?? "#f6d365" }}
                  />
                  {a.stephanus}
                  <span className="opacity-60">{a.lang === "grc" ? "grego" : a.lang === "por" ? "português" : "inglês"}</span>
                </span>
                <span
                  lang={a.lang === "grc" ? "grc" : a.lang === "por" ? "pt-BR" : "en"}
                  className={`line-clamp-4 text-[13px] leading-snug text-[var(--ink)] ${a.lang === "grc" ? "font-[family-name:var(--font-greek)]" : "font-[family-name:var(--font-serif)]"}`}
                >
                  {a.quote}
                </span>
                {a.note?.trim() && (
                  <span className="mt-1.5 block border-l-2 border-[var(--accent)]/50 pl-2 text-[12px] italic leading-snug text-[var(--ink-soft)]">
                    {a.note}
                  </span>
                )}
              </button>

              <div className="mt-1.5 flex items-center gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onEditNote(a)}
                  className="rounded px-1.5 py-0.5 text-[10px] text-[var(--ink-faint)] hover:bg-[var(--rule)]/60 hover:text-[var(--ink)]"
                >
                  {a.note?.trim() ? "editar nota" : "+ nota"}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuFor(menuFor === a.id ? null : a.id)}
                  className="rounded px-1.5 py-0.5 text-[10px] text-[var(--ink-faint)] hover:bg-[var(--rule)]/60 hover:text-[var(--ink)]"
                >
                  cor
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(a.id)}
                  className="ml-auto rounded px-1.5 py-0.5 text-[10px] text-[var(--ink-faint)] hover:bg-red-500/10 hover:text-red-600"
                >
                  excluir
                </button>
              </div>

              {menuFor === a.id && (
                <div className="mt-1.5 flex gap-1.5">
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      onClick={() => {
                        onRecolor(a.id, c.id);
                        setMenuFor(null);
                      }}
                      className="size-5 rounded-full border border-black/10 transition hover:scale-110"
                      style={{ background: c.hex }}
                    />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
