/** Finds the lines of a viewer that are selected, pressed or in sight. `data-at` on a line is its key. */
import type { CommentSpot } from '#soroe-ui';

/** Room for the button beside selected text, in CSS pixels. */
const [WIDE, HIGH, GAP] = [130, 44, 8];

/** The key of the line that a node is in. Side by side, a line that did not change is there twice. */
export function keyAt(node: unknown): string | undefined {
  const el = node instanceof Element ? node : node instanceof Node ? node.parentElement : null;
  const line = el?.closest<HTMLElement>('[data-at], [data-twin]');
  return line?.dataset['at'] ?? line?.dataset['twin'];
}

export const lineOf = (scroller: HTMLElement, key: string): HTMLElement | undefined =>
  linesIn(scroller).find((line) => line.dataset['at'] === key);

export const linesIn = (scroller: HTMLElement): HTMLElement[] => [
  ...scroller.querySelectorAll<HTMLElement>('[data-at]'),
];

/** The first line that is wholly in sight, or the first of all. */
export function firstInSight(scroller: HTMLElement): string | undefined {
  const top = Math.max(0, scroller.getBoundingClientRect().top);
  const lines = linesIn(scroller);
  const line = lines.find((one) => one.getBoundingClientRect().top >= top) ?? lines[0];
  return line?.dataset['at'];
}

/** The selection, when it begins and ends in the lines of this viewer. */
function rangeIn(scroller: HTMLElement): Range | undefined {
  const selection = scroller.ownerDocument.getSelection();
  if (selection === null || selection.isCollapsed || selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  return scroller.contains(range.commonAncestorContainer) ? range : undefined;
}

/** The keys of the first and the last line that are selected. */
export function selectedKeys(scroller: HTMLElement): [first: string, last: string] | undefined {
  const range = rangeIn(scroller);
  if (range === undefined) return undefined;
  const first = keyAt(range.startContainer);
  if (first === undefined) return undefined;
  // Three presses select a line up to the start of the next one, which has nothing selected
  const isBefore = range.endOffset === 0 && keyAt(range.endContainer) !== first;
  const keys = linesIn(scroller).map((line) => line.dataset['at'] ?? '');
  const end = keyAt(range.endContainer);
  const last = isBefore && end !== undefined ? keys[keys.indexOf(end) - 1] : end;
  return [first, last ?? first];
}

/** Where the button goes: below the end of the selection, or above where there is no room. */
export function spotOf(scroller: HTMLElement): CommentSpot | undefined {
  const rects = [...(rangeIn(scroller)?.getClientRects() ?? [])];
  const last = rects.findLast((rect) => rect.width > 0);
  if (last === undefined) return undefined;
  const frame = scroller.getBoundingClientRect();
  if (last.bottom < frame.top || last.top > frame.bottom) return undefined;
  const [left, below] = [last.right - frame.left, last.bottom - frame.top + GAP];
  const top = below + HIGH > frame.height ? last.top - frame.top - HIGH : below;
  return {
    left: `${Math.max(GAP, Math.min(left - WIDE / 2, frame.width - WIDE - GAP))}px`,
    top: `${Math.max(GAP, top)}px`,
  };
}
