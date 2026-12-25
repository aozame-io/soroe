/** The marks of the comments as they are drawn on the paper, and the room for the button beside selected text. */
import type { CommentSpot, CommentThread } from '#soroe-ui';

import type { DocxPlace, DocxText, Located, Piece } from './docxPlaces';

/** Room for the button beside selected text, in CSS pixels. */
const [WIDE, HIGH, GAP] = [130, 44, 8];
/** How far the buttons of two comments are apart at least. */
const PIN = 28;

type Box = { left: number; top: number; width: number; height: number };
/** A comment as it is drawn, in pixels from the corner of the paper. Without a thread it is the one being written. */
export type Remark = {
  thread: CommentThread<DocxPlace> | undefined;
  isSelected: boolean;
  /** The lines of its words. */
  lines: readonly Box[];
  /** How far down its button is. */
  pin: number;
};

/** The last piece that begins at a place of the text or before it. A long file has very many: it is not read through. */
function pieceAt(pieces: readonly Piece[], at: number): number {
  let [low, high] = [0, pieces.length];
  // oxlint-disable-next-line no-restricted-syntax -- halves the range each time
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if ((pieces[middle]?.start ?? 0) <= at) low = middle;
    else high = middle;
  }
  return low;
}

/** The lines on the screen of a part of the text. */
export function linesOf(file: DocxText, [start, end]: readonly [number, number]): DOMRect[] {
  const rects: DOMRect[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- a long file has very many pieces: stops at the end of the remark
  for (let i = pieceAt(file.pieces, start); i < file.pieces.length; i += 1) {
    const piece = file.pieces[i];
    if (piece === undefined || piece.start >= end) break;
    const [from, to] = [Math.max(0, start - piece.start), end - piece.start];
    if (from >= piece.node.length) continue;
    const range = piece.node.ownerDocument.createRange();
    range.setStart(piece.node, from);
    range.setEnd(piece.node, Math.min(to, piece.node.length));
    rects.push(...range.getClientRects());
  }
  return rects.filter(({ width, height }) => width > 0 && height > 0);
}

/** Where the button goes: below the end of the selection, or above where there is no room. */
export function spotOf(desk: HTMLElement, range: Range): CommentSpot | undefined {
  const last = [...range.getClientRects()].findLast((rect) => rect.width > 0);
  if (last === undefined) return undefined;
  const frame = desk.getBoundingClientRect();
  if (last.bottom < frame.top || last.top > frame.bottom) return undefined;
  const [left, below] = [last.right - frame.left, last.bottom - frame.top + GAP];
  const top = below + HIGH > frame.height ? last.top - frame.top - HIGH : below;
  return {
    left: `${Math.max(GAP, Math.min(left - WIDE / 2, frame.width - WIDE - GAP))}px`,
    top: `${Math.max(GAP, top)}px`,
  };
}

/** The marks from top to bottom. Buttons of comments on one line stand one below the other. */
export function remarksOf(
  wanted: readonly (Pick<Remark, 'thread' | 'isSelected'> & { at: Located })[],
  text: DocxText,
  paper: HTMLElement,
): Remark[] {
  const corner = paper.getBoundingClientRect();
  const remarks = wanted.map(({ thread, isSelected, at }): Remark => {
    const lines = (at.part === undefined ? [] : linesOf(text, at.part)).map(
      ({ left, top, width, height }) => ({
        left: left - corner.left,
        top: top - corner.top,
        width,
        height,
      }),
    );
    const block = text.blocks[at.block - 1]?.element.getBoundingClientRect();
    return { thread, isSelected, lines, pin: lines[0]?.top ?? (block?.top ?? 0) - corner.top };
  });
  let free = 0;
  return remarks
    .toSorted((a, b) => a.pin - b.pin)
    .map((remark) => {
      if (remark.thread === undefined) return remark;
      const pin = Math.max(free, remark.pin);
      free = pin + PIN;
      return { thread: remark.thread, isSelected: remark.isSelected, lines: remark.lines, pin };
    });
}
