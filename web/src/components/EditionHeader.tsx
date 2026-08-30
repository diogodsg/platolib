import type { EditionInfo } from "@shared/types.ts";
import { GRID } from "./SectionView.tsx";

const LANG_NAME: Record<string, string> = {
  grc: "Grego",
  eng: "Inglês",
  por: "Português",
};

/** Quem assina a edição: tradutor, ou o editor do texto no caso do original. */
export const attribution = (e: EditionInfo) =>
  e.translator ?? e.editor ?? e.label;

/**
 * Faixa fixa com o nome de cada tradução, alinhada às colunas do texto.
 *
 * Com três ou quatro colunas deixa de ser óbvio quem traduziu o quê, e a
 * diferença entre elas é justamente o que se está lendo — a atribuição precisa
 * ficar visível o tempo todo, não escondida num menu.
 */
export function EditionHeader({ editions }: { editions: EditionInfo[] }) {
  return (
    <div className="sticky top-0 z-10 -mt-2 mb-2 border-b border-[var(--rule)] bg-[var(--paper)]/95 py-2 backdrop-blur">
      <div className={GRID[editions.length] ?? GRID[3]}>
        {editions.map((e) => (
          <div key={e.slug} className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                {LANG_NAME[e.lang] ?? e.lang}
              </span>
              {e.generated && (
                <span
                  title="Tradução gerada por modelo de linguagem, não por tradutor humano."
                  className="rounded-[3px] border border-[var(--accent)]/40 px-1 text-[9px] font-semibold uppercase tracking-wider text-[var(--accent)]"
                >
                  IA
                </span>
              )}
            </div>
            <div className="truncate text-[13px] font-semibold text-[var(--ink-soft)]" title={attribution(e)}>
              {attribution(e)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
