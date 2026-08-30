import { memo } from "react";
import type { EditionInfo, Lang, Section } from "@shared/types.ts";

/**
 * Chave de registro de uma coluna.
 *
 * É `seção:edição`, e não `seção:idioma`, porque desde que há mais de uma
 * tradução em português o idioma deixou de identificar uma coluna.
 */
export const columnKey = (sectionId: number, edition: string) =>
  `${sectionId}:${edition}`;

export const htmlLang = (lang: Lang) =>
  lang === "grc" ? "grc" : lang === "por" ? "pt-BR" : "en";

export const langFont = (lang: Lang) =>
  lang === "grc"
    ? "font-[family-name:var(--font-greek)]"
    : "font-[family-name:var(--font-serif)]";

interface Props {
  section: Section;
  editions: EditionInfo[];
  /** Registra a raiz de cada coluna para a pintura de destaques. */
  register: (key: string, el: HTMLElement | null) => void;
  onNoteClick: (text: string) => void;
}

function Column({
  section, edition, register, onNoteClick,
}: { section: Section; edition: EditionInfo } & Pick<Props, "register" | "onNoteClick">) {
  const blocks = section.texts[edition.slug] ?? [];

  if (blocks.length === 0) {
    return (
      <div className="text-sm italic text-[var(--ink-faint)]">
        {/* Lacuna real: o TEI inglês do Perseus não cobre certas seções, e a
            ancoragem do português não alcança todas. */}
        (esta edição não cobre {section.stephanus})
      </div>
    );
  }

  const notes = blocks.flatMap((b) => b.notes.map((n) => ({ ...n, blockId: b.id })));
  const approx = blocks.some((b) => b.approx);

  return (
    <div>
      {approx && (
        <span
          data-nontext
          title="O limite desta seção foi estimado: o marcador Stephanus impresso na margem não pôde ser lido no scan."
          className="mb-1 inline-flex cursor-help select-none items-center gap-1 text-[10px] uppercase tracking-wider text-[var(--ink-faint)]"
        >
          <span className="inline-block size-1 rounded-full bg-current" />
          limite estimado
        </span>
      )}
      <div
        ref={(el) => register(columnKey(section.id, edition.slug), el)}
        lang={htmlLang(edition.lang)}
        className="prose-plato"
        onClick={(e) => {
          const target = e.target as HTMLElement;
          const ref = target.closest<HTMLElement>(".noteref");
          if (!ref) return;
          const idx = Number(ref.dataset.note);
          const block = blocks.find((b) => b.notes.some((n) => n.idx === idx));
          const note = block?.notes.find((n) => n.idx === idx);
          if (note) onNoteClick(note.text);
        }}
        dangerouslySetInnerHTML={{
          __html: blocks.map((b) => `<p>${b.html}</p>`).join(""),
        }}
      />
      {notes.length > 0 && (
        <details className="mt-2 text-[13px] text-[var(--ink-faint)]">
          <summary className="cursor-pointer select-none text-[11px] uppercase tracking-wider hover:text-[var(--ink-soft)]">
            {notes.length} {notes.length === 1 ? "nota" : "notas"} do tradutor
          </summary>
          <ol className="mt-1.5 space-y-1.5 border-l border-[var(--rule)] pl-3">
            {notes.map((n, i) => (
              <li key={`${n.blockId}-${n.idx}-${i}`} className="leading-snug">
                <span className="mr-1 font-semibold text-[var(--accent)]">{n.idx}.</span>
                {n.text}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

export const GRID: Record<number, string> = {
  1: "",
  2: "grid gap-8 lg:grid-cols-2",
  3: "grid gap-7 xl:grid-cols-3",
  4: "grid gap-6 xl:grid-cols-4",
};

export const SectionView = memo(function SectionView({
  section, editions, register, onNoteClick,
}: Props) {
  return (
    <section
      id={`s-${section.id}`}
      data-section-id={section.id}
      className="scroll-mt-24 border-t border-dotted border-[var(--rule)] py-3 first:border-t-0"
    >
      <div className={GRID[editions.length] ?? GRID[3]}>
        {editions.map((edition, i) => (
          <div key={edition.slug} className="relative">
            {/* Stephanus na margem, como numa edição crítica. Só na primeira
                coluna: repetir seria ruído, já que a referência é a mesma. */}
            {i === 0 && (
              <>
                <span
                  data-nontext
                  className="absolute -left-14 top-0.5 hidden select-none font-[family-name:var(--font-sans)] text-[11px] tabular-nums text-[var(--ink-faint)] xl:block"
                >
                  {section.stephanus}
                </span>
                <span
                  data-nontext
                  className="mb-1 block select-none font-[family-name:var(--font-sans)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)] xl:hidden"
                >
                  {section.stephanus}
                </span>
              </>
            )}
            <Column
              section={section}
              edition={edition}
              register={register}
              onNoteClick={onNoteClick}
            />
          </div>
        ))}
      </div>
    </section>
  );
});
