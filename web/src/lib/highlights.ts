/**
 * Pintura dos destaques via CSS Custom Highlight API.
 *
 * A alternativa tradicional — envolver trechos em <mark> — obrigaria a mutar o
 * DOM que o React controla e a resolver sobreposições na mão, cortando os
 * trechos em segmentos disjuntos. A Custom Highlight API resolve os dois
 * problemas: o destaque vive fora da árvore, então o React segue dono do DOM, e
 * sobreposições são compostas pelo próprio navegador.
 *
 * O preço é que um destaque não é um elemento e portanto não recebe eventos —
 * daí a detecção por ponto em offsets.ts.
 */

import { toRange } from "./offsets.ts";

export const HIGHLIGHT_PREFIX = "hl-";

type HighlightRegistry = Map<string, Highlight> & {
  set(name: string, highlight: Highlight): HighlightRegistry;
  delete(name: string): boolean;
};

function registry(): HighlightRegistry | null {
  const css = (globalThis as any).CSS;
  return css && "highlights" in css ? (css.highlights as HighlightRegistry) : null;
}

export const supportsHighlights = (): boolean => registry() !== null;

export interface PaintSpan {
  id: number;
  start: number;
  end: number;
  color: string;
}

/**
 * Repinta todos os destaques.
 *
 * Recebe as raízes de TODAS as colunas visíveis de uma vez, porque o registro de
 * destaques é global no documento: pintar coluna a coluna faria cada chamada
 * apagar a anterior. A chave é `sectionId:lang`, já que no modo paralelo a mesma
 * seção tem duas colunas com deslocamentos independentes.
 */
export function paint(
  roots: Map<string, HTMLElement>,
  spansByColumn: Map<string, PaintSpan[]>,
  activeId: number | null,
): void {
  const reg = registry();
  if (!reg) return;

  const byColor = new Map<string, Range[]>();
  const active: Range[] = [];

  for (const [key, spans] of spansByColumn) {
    const root = roots.get(key);
    if (!root) continue;
    for (const span of spans) {
      const range = toRange(root, span.start, span.end);
      if (!range) continue;
      if (span.id === activeId) {
        active.push(range);
        continue;
      }
      const list = byColor.get(span.color) ?? [];
      list.push(range);
      byColor.set(span.color, list);
    }
  }

  clear();
  for (const [color, ranges] of byColor) {
    if (ranges.length) reg.set(`${HIGHLIGHT_PREFIX}${color}`, new Highlight(...ranges));
  }
  if (active.length) reg.set(`${HIGHLIGHT_PREFIX}active`, new Highlight(...active));
}

export function clear(): void {
  const reg = registry();
  if (!reg) return;
  for (const name of [...reg.keys()]) {
    if (name.startsWith(HIGHLIGHT_PREFIX)) reg.delete(name);
  }
}
