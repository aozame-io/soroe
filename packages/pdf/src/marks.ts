/**
 * The found words on a painted page: ranges over the text that pdf.js laid on it, shown with the CSS
 * Custom Highlight API, which colors text without changing the page's elements. A browser without it
 * shows no color; going from one found word to the next still works.
 */
import { findAll } from './search';

/** The names in `::highlight()` of pdf.module.css. One of each for a document, whatever the viewers. */
const ALL = 'soroe-pdf-found';
const NOW = 'soroe-pdf-current';

export type Piece = { node: Text; start: number };

const isText = (node: Node): node is Text => node.nodeType === 3;

/** The text of a page as the engine tells it: the spans one after the other, a line end where pdf.js put one. */
export function piecesOf(element: HTMLElement): { text: string; pieces: Piece[] } {
  const walker = element.ownerDocument.createTreeWalker(element, 5 /* elements and texts */);
  const pieces: Piece[] = [];
  let text = '';
  // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node.nodeName === 'BR') text += '\n';
    if (!isText(node)) continue;
    pieces.push({ node, start: text.length });
    text += node.data;
  }
  return { text, pieces };
}

/** The place in a text node of a place in the whole text. */
function placeOf(pieces: readonly Piece[], at: number): [node: Text, offset: number] | undefined {
  const piece = pieces.findLast((one) => one.start <= at) ?? pieces[0];
  if (piece === undefined) return undefined;
  return [piece.node, Math.max(0, Math.min(at - piece.start, piece.node.length))];
}

/** The range of a part of the text of a painted page. */
export function rangeOf(
  element: HTMLElement,
  pieces: readonly Piece[],
  [start, end]: readonly [number, number],
): Range | undefined {
  const [from, to] = [placeOf(pieces, start), placeOf(pieces, end)];
  if (from === undefined || to === undefined) return undefined;
  const range = element.ownerDocument.createRange();
  range.setStart(...from);
  range.setEnd(...to);
  return range;
}

/** A range for each place the query is found on a painted page, in the order of the text. */
export function rangesOf(element: HTMLElement, query: string): Range[] {
  const { text, pieces } = piecesOf(element);
  return findAll(text, query).flatMap((part) => rangeOf(element, pieces, part) ?? []);
}

/** Scrolls so that a box on a page is in the window, when it is not wholly there. */
export function reveal(scroller: HTMLElement, box: DOMRect): void {
  const frame = scroller.getBoundingClientRect();
  if (box.top < frame.top || box.bottom > frame.bottom)
    scroller.scrollTop += box.top - frame.top - scroller.clientHeight / 3;
  scroller.scrollLeft += Math.min(0, box.left - frame.left) + Math.max(0, box.right - frame.right);
}

type Painter = {
  /** Colors these ranges as found, and no longer those it colored before for the same key. */
  set: (key: number, ranges: readonly Range[]) => void;
  /** The one found word the reader is at, or none. */
  point: (range: Range | undefined) => void;
  clear: () => void;
};

/** What colors the ranges of one viewer. */
export function createPainter(view: (Window & typeof globalThis) | null): Painter {
  const css: { highlights?: HighlightRegistry } | undefined = view?.CSS;
  const makers: { Highlight?: typeof Highlight } = view ?? {};
  const [registry, Maker] = [css?.highlights, makers.Highlight];
  const mine = new Map<number, readonly Range[]>();
  let pointed: Range | undefined;

  const highlightOf = (name: string): Highlight | undefined => {
    if (registry === undefined || Maker === undefined) return undefined;
    const known = registry.get(name);
    if (known !== undefined) return known;
    const made = new Maker();
    registry.set(name, made);
    return made;
  };

  const set = (key: number, ranges: readonly Range[]): void => {
    const all = highlightOf(ALL);
    (mine.get(key) ?? []).forEach((range) => {
      all?.delete(range);
    });
    ranges.forEach((range) => {
      all?.add(range);
    });
    if (ranges.length === 0) mine.delete(key);
    else mine.set(key, ranges);
  };

  const point = (range: Range | undefined): void => {
    const now = highlightOf(NOW);
    if (pointed !== undefined) now?.delete(pointed);
    if (range !== undefined) now?.add(range);
    pointed = range;
  };

  return {
    set,
    point,
    clear() {
      [...mine.keys()].forEach((key) => {
        set(key, []);
      });
      point(undefined);
    },
  };
}
