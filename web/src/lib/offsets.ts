/**
 * Deslocamentos de texto dentro de uma seção.
 *
 * Uma anotação é gravada como um par de deslocamentos em caracteres sobre o
 * texto visível da seção naquela edição. "Texto visível" tem definição precisa:
 * a concatenação dos nós de texto em ordem de documento, ignorando qualquer
 * subárvore marcada com `data-nontext`.
 *
 * O `data-nontext` existe por causa das chamadas de nota da Loeb. Elas são
 * numerais que o tradutor inseriu — se entrassem na contagem, um destaque feito
 * antes de uma nota se deslocaria em relação ao mesmo trecho lido sem notas, e
 * a âncora dependeria de detalhe editorial em vez do texto de Platão.
 */

const NONTEXT = "[data-nontext]";

function walker(root: HTMLElement): TreeWalker {
  return document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = (node as Text).parentElement;
      if (parent?.closest(NONTEXT)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
}

/** Nós de texto contáveis, em ordem de documento. */
export function textNodes(root: HTMLElement): Text[] {
  const out: Text[] = [];
  const w = walker(root);
  let n: Node | null;
  while ((n = w.nextNode())) out.push(n as Text);
  return out;
}

/** Texto visível completo da raiz. */
export function visibleText(root: HTMLElement): string {
  let s = "";
  for (const n of textNodes(root)) s += n.data;
  return s;
}

/** Converte (nó, deslocamento) para posição absoluta na raiz, ou -1. */
export function toOffset(root: HTMLElement, node: Node, offset: number): number {
  let total = 0;
  for (const n of textNodes(root)) {
    if (n === node) return total + offset;
    total += n.data.length;
  }
  // A seleção pode terminar num nó-elemento; aproxima pelo total consumido.
  return node.nodeType === Node.ELEMENT_NODE ? total : -1;
}

/** Constrói um Range a partir de deslocamentos absolutos. Null se fora da faixa. */
export function toRange(root: HTMLElement, start: number, end: number): Range | null {
  if (end <= start) return null;
  const nodes = textNodes(root);
  let acc = 0;
  let startNode: Text | null = null;
  let startAt = 0;
  let endNode: Text | null = null;
  let endAt = 0;

  for (const n of nodes) {
    const len = n.data.length;
    if (startNode === null && start < acc + len) {
      startNode = n;
      startAt = start - acc;
    }
    if (end <= acc + len) {
      endNode = n;
      endAt = end - acc;
      break;
    }
    acc += len;
  }
  if (!startNode || !endNode) return null;

  const range = document.createRange();
  range.setStart(startNode, Math.max(0, Math.min(startAt, startNode.data.length)));
  range.setEnd(endNode, Math.max(0, Math.min(endAt, endNode.data.length)));
  return range;
}

export interface SelectionSpan {
  start: number;
  end: number;
  quote: string;
  rect: DOMRect;
}

/**
 * Lê a seleção corrente do navegador como um par de deslocamentos na raiz.
 * Retorna null se a seleção estiver vazia, colapsada ou fora da raiz.
 */
export function readSelection(root: HTMLElement): SelectionSpan | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;

  const range = sel.getRangeAt(0);
  if (!root.contains(range.commonAncestorContainer)) return null;

  const start = toOffset(root, range.startContainer, range.startOffset);
  const end = toOffset(root, range.endContainer, range.endOffset);
  if (start < 0 || end < 0 || end <= start) return null;

  const quote = range.toString().replace(/\s+/g, " ").trim();
  if (!quote) return null;

  return { start, end, quote, rect: range.getBoundingClientRect() };
}

/**
 * Descobre qual deslocamento está sob um ponto da tela.
 * Usado para saber em qual destaque o leitor clicou — como os destaques são
 * pintados pela Custom Highlight API, não existe elemento para receber o
 * clique, então a detecção é geométrica.
 */
export function offsetAtPoint(root: HTMLElement, x: number, y: number): number | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };

  let node: Node | null = null;
  let offset = 0;

  if (typeof doc.caretPositionFromPoint === "function") {
    const pos = doc.caretPositionFromPoint(x, y);
    if (pos) {
      node = pos.offsetNode;
      offset = pos.offset;
    }
  } else if (typeof doc.caretRangeFromPoint === "function") {
    const r = doc.caretRangeFromPoint(x, y);
    if (r) {
      node = r.startContainer;
      offset = r.startOffset;
    }
  }

  if (!node || !root.contains(node)) return null;
  const at = toOffset(root, node, offset);
  return at < 0 ? null : at;
}
