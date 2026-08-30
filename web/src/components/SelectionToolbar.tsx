import { HIGHLIGHT_COLORS } from "@shared/types.ts";

export interface PendingSelection {
  sectionId: number;
  editionId: number;
  lang: string;
  start: number;
  end: number;
  quote: string;
  x: number;
  y: number;
}

interface Props {
  selection: PendingSelection;
  onHighlight: (color: string) => void;
  onNote: () => void;
  onCopy: () => void;
  onDismiss: () => void;
}

export function SelectionToolbar({
  selection, onHighlight, onNote, onCopy, onDismiss,
}: Props) {
  // Mantém a barra dentro da janela mesmo quando a seleção está na borda.
  const left = Math.min(Math.max(selection.x, 130), window.innerWidth - 130);
  const top = Math.max(selection.y - 52, 8);

  return (
    <div
      role="toolbar"
      aria-label="Ações sobre o trecho selecionado"
      style={{ left, top }}
      className="fixed z-50 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-[var(--rule)] bg-[var(--paper-raised)] px-1.5 py-1.5 shadow-[var(--shadow)]"
      onMouseDown={(e) => e.preventDefault()} // não descartar a seleção
    >
      {HIGHLIGHT_COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          title={c.label}
          aria-label={`Destacar em ${c.label.toLowerCase()}`}
          onClick={() => onHighlight(c.id)}
          className="size-6 rounded-full border border-black/10 transition hover:scale-110"
          style={{ background: c.hex }}
        />
      ))}

      <span className="mx-1 h-5 w-px bg-[var(--rule)]" />

      <button
        type="button"
        onClick={onNote}
        title="Destacar e escrever uma nota"
        className="grid size-7 place-items-center rounded-lg text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/60 hover:text-[var(--ink)]"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 20h9" strokeLinecap="round" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" strokeLinejoin="round" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onCopy}
        title="Copiar com a referência Stephanus"
        className="grid size-7 place-items-center rounded-lg text-[var(--ink-soft)] transition hover:bg-[var(--rule)]/60 hover:text-[var(--ink)]"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15V5a2 2 0 0 1 2-2h10" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onDismiss}
        title="Fechar"
        className="grid size-7 place-items-center rounded-lg text-[var(--ink-faint)] transition hover:bg-[var(--rule)]/60 hover:text-[var(--ink)]"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
