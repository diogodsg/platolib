import { memo } from "react";
import type { Lang, Section } from "@shared/types.ts";

/** Chave de registro de uma coluna: uma seção pode ter uma por idioma. */
export const columnKey = (sectionId: number, lang: Lang) => `${sectionId}:${lang}`;

interface Props {
  section: Section;
  langs: Lang[];
  /** Registra a raiz de cada coluna para a pintura de destaques. */
  register: (key: string, el: HTMLElement | null) => void;
  onNoteClick: (text: string) => void;
}

function Column({
  section, lang, register, onNoteClick,
}: { section: Section; lang: Lang } & Pick<Props, "register" | "onNoteClick">) {
  const blocks = section.texts[lang] ?? [];

  if (blocks.length === 0) {
    return (
      <div className="text-sm italic text-[var(--ink-faint)]">
        {/* Lacuna real da fonte: o TEI inglês do Perseus não cobre esta seção. */}
        (esta edição não cobre {section.stephanus})
      </div>
    );
  }

  const notes = blocks.flatMap((b) => b.notes.map((n) => ({ ...n, blockId: b.id })));

  return (
    <div>
      <div
        ref={(el) => register(columnKey(section.id, lang), el)}
        lang={lang === "grc" ? "grc" : "en"}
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

export const SectionView = memo(function SectionView({
  section, langs, register, onNoteClick,
}: Props) {
  const parallel = langs.length > 1;

  return (
    <section
      id={`s-${section.id}`}
      data-section-id={section.id}
      className="scroll-mt-24 border-t border-dotted border-[var(--rule)] py-3 first:border-t-0"
    >
      <div className={parallel ? "grid gap-8 lg:grid-cols-2" : ""}>
        {langs.map((lang, i) => (
          <div key={lang} className="relative">
            {/* Stephanus na margem, como numa edição crítica. Só na primeira
                coluna: repetir seria ruído, já que a referência é a mesma. */}
            {i === 0 && (
              <span
                data-nontext
                className="absolute -left-14 top-0.5 hidden select-none font-[family-name:var(--font-sans)] text-[11px] tabular-nums text-[var(--ink-faint)] xl:block"
              >
                {section.stephanus}
              </span>
            )}
            {i === 0 && (
              <span
                data-nontext
                className="mb-1 block select-none font-[family-name:var(--font-sans)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)] xl:hidden"
              >
                {section.stephanus}
              </span>
            )}
            <Column
              section={section}
              lang={lang}
              register={register}
              onNoteClick={onNoteClick}
            />
          </div>
        ))}
      </div>
    </section>
  );
});
