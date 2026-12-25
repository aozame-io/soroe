/** What changed between two texts, or what a patch says, as rows to draw. */
import { diffArrays, diffWordsWithSpace, parsePatch, type StructuredPatch } from 'diff';

import type { Line } from './colors';
import { pairsOf } from './diffPairs';
import { linesOf } from './lines';
import type { DrawnPiece } from './pieces';

export type Side = 'before' | 'after';
/** From this character of a line to before that one. */
type Span = readonly [from: number, to: number];
export type Row = {
  text: string;
  /** Its number in each text; a line that is only in one of them has one. */
  before?: number;
  after?: number;
  /** The words that are not in the line on the other side. */
  changed?: readonly Span[];
  /** The file ends here without a line break, and the patch says so. */
  isEnd?: true;
};
/** `fold`: rows that did not change, to open. `gap`: lines that a patch leaves out before this one. */
export type Block = { kind: 'rows' | 'fold'; rows: readonly Row[] } | { kind: 'gap'; line: number };
/** Lines that follow each other in one of the texts: they get their colors together. */
type Scrap = { side: Side; first: number; text: string };
export type FileDiff = {
  name?: string | undefined;
  /** Its name before, when it was another. */
  was?: string | undefined;
  /** What is to say about it in place of rows, or beside its name. */
  note?: 'same' | 'sameLines' | 'binary' | 'noLines' | undefined;
  state?: 'created' | 'deleted' | undefined;
  blocks: readonly Block[];
  scraps: readonly Scrap[];
  added: number;
  removed: number;
};

/** Two texts further apart than this are shown as one replaced by the other: comparing them would hold the page up. */
const MOST_CHANGES = 5000;
/** Looking for changed words stops here: in so long a diff nobody reads them, and it takes time. */
const MOST_COMPARED = 2000;
const LONGEST_COMPARED = 500;
/** A line that shares less than this with the one before it is another line, not a changed one. */
const LEAST_SHARED = 0.4;
/** A button takes the room of a line, so it stands for some of them. */
const LEAST_FOLDED = 3;

const isSame = (row: Row): boolean => row.before !== undefined && row.after !== undefined;

/** The words that differ between a line and the one that took its place. */
function wordsOf(before: string, after: string): Record<Side, Span[]> | undefined {
  if (Math.max(before.length, after.length) > LONGEST_COMPARED) return undefined;
  const spans: Record<Side, Span[]> = { before: [], after: [] };
  const at = { before: 0, after: 0 };
  let shared = 0;
  diffWordsWithSpace(before, after).forEach(({ value, added, removed }) => {
    if (!added && !removed) shared += value.trim().length;
    (['before', 'after'] as const).forEach((side) => {
      if (side === 'before' ? added : removed) return;
      if (added || removed) spans[side].push([at[side], at[side] + value.length]);
      at[side] += value.length;
    });
  });
  const longer = Math.max(before.trim().length, after.trim().length);
  return shared < longer * LEAST_SHARED ? undefined : spans;
}

/** Runs of rows that changed: the removed ones and those that came in their place. */
export function runsOf(rows: readonly Row[]): { same?: Row; removed: Row[]; added: Row[] }[] {
  const runs: { same?: Row; removed: Row[]; added: Row[] }[] = [];
  let isOpen = false;
  rows.forEach((row) => {
    if (isSame(row)) {
      runs.push({ same: row, removed: [], added: [] });
      isOpen = false;
      return;
    }
    const last = runs.at(-1);
    // Removed lines after added ones are the next change
    if (!isOpen || last === undefined || (row.before !== undefined && last.added.length > 0))
      runs.push({ removed: [], added: [] });
    isOpen = true;
    runs.at(-1)?.[row.before === undefined ? 'added' : 'removed'].push(row);
  });
  return runs;
}

/** Marks the changed words in lines that stand for each other. */
function markWords(rows: readonly Row[]): void {
  let compared = 0;
  // oxlint-disable-next-line no-restricted-syntax -- comparing words is slow: gives up after `MOST_COMPARED` lines
  for (const { removed, added } of runsOf(rows))
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (const [row, other] of pairsOf(removed, added)) {
      if (row === undefined || other === undefined) continue;
      compared += 1;
      if (compared > MOST_COMPARED) return;
      const words = wordsOf(row.text, other.text);
      if (words === undefined) continue;
      row.changed = words.before;
      other.changed = words.after;
    }
}

/** Puts the rows that did not change, and are not near one that did, into folds. */
function folded(rows: readonly Row[], context: number): Block[] {
  const near = new Uint8Array(rows.length);
  let last = Number.NEGATIVE_INFINITY;
  rows.forEach((row, at) => {
    if (!isSame(row)) last = at;
    if (at - last <= context) near[at] = 1;
  });
  last = Number.POSITIVE_INFINITY;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every line of the file, from the end
  for (let at = rows.length - 1; at >= 0; at -= 1) {
    const row = rows[at];
    if (row !== undefined && !isSame(row)) last = at;
    if (last - at <= context) near[at] = 1;
  }
  const blocks: { kind: 'rows' | 'fold'; rows: Row[] }[] = [];
  let from = 0;
  // oxlint-disable-next-line no-restricted-syntax -- each round begins where the block before ended
  while (from < rows.length) {
    let to = from;
    // oxlint-disable-next-line no-restricted-syntax -- as above
    while (to < rows.length && near[to] === near[from]) to += 1;
    const isFold = near[from] === 0 && to - from >= LEAST_FOLDED;
    const previous = blocks.at(-1);
    const own = rows.slice(from, to);
    if (!isFold && previous?.kind === 'rows') previous.rows = [...previous.rows, ...own];
    else blocks.push({ kind: isFold ? 'fold' : 'rows', rows: own });
    from = to;
  }
  return blocks;
}

const count = (rows: readonly Row[], side: Side): number =>
  rows.filter((row) => !isSame(row) && row[side] !== undefined).length;

/** The changes from one text to another. */
export function diffOf(before: string, after: string, context: number): FileDiff {
  const [old, now] = [linesOf(before), linesOf(after)];
  // An empty text has no lines, not an empty one
  if (before === '') old.pop();
  if (after === '') now.pop();
  const parts = diffArrays(old, now, { maxEditLength: MOST_CHANGES }) ?? [
    { value: old, removed: true, added: false },
    { value: now, removed: false, added: true },
  ];
  const rows: Row[] = [];
  const at = { before: 0, after: 0 };
  parts.forEach(({ value, added, removed }) => {
    value.forEach((text) => {
      rows.push({
        text,
        ...(added ? {} : { before: (at.before += 1) }),
        ...(removed ? {} : { after: (at.after += 1) }),
      });
    });
  });
  markWords(rows);
  const [added, removed] = [count(rows, 'after'), count(rows, 'before')];
  const isUnchanged = added + removed === 0;
  return {
    note: isUnchanged ? (before === after ? 'same' : 'sameLines') : undefined,
    blocks: isUnchanged ? [] : folded(rows, context),
    scraps: [
      { side: 'before', first: 1, text: old.join('\n') },
      { side: 'after', first: 1, text: now.join('\n') },
    ],
    added,
    removed,
  };
}

const NOWHERE = '/dev/null';

/** The name without the `a/` and `b/` that git puts before it. */
const bare = (name: string | undefined, isGit: boolean): string | undefined =>
  name === undefined || name === NOWHERE ? undefined : isGit ? name.replace(/^[ab]\//u, '') : name;

function fileOf(patch: StructuredPatch): FileDiff {
  const { oldFileName, newFileName, hunks } = patch;
  const isGit =
    patch.isGit === true ||
    [oldFileName, newFileName].every((name) => name === NOWHERE || /^[ab]\//u.test(name ?? ''));
  const [was, now] = [bare(oldFileName, isGit), bare(newFileName, isGit)];
  const blocks: Block[] = [];
  const scraps: Scrap[] = [];
  const all: Row[] = [];
  let next = 1;
  hunks.forEach(({ oldStart, newStart, newLines, lines }) => {
    const at = { before: oldStart, after: newStart };
    const rows: Row[] = [];
    lines.forEach((line) => {
      const sign = line[0];
      const last = rows.at(-1);
      if (sign === '\\') {
        if (last !== undefined) last.isEnd = true;
        return;
      }
      const row: Row = { text: line.slice(1).replace(/\r$/u, '') };
      if (sign !== '+') {
        row.before = at.before;
        at.before += 1;
      }
      if (sign !== '-') {
        row.after = at.after;
        at.after += 1;
      }
      rows.push(row);
    });
    markWords(rows);
    if (newStart > next) blocks.push({ kind: 'gap', line: newStart });
    next = newStart + newLines;
    blocks.push({ kind: 'rows', rows });
    all.push(...rows);
    (['before', 'after'] as const).forEach((side) => {
      scraps.push({
        side,
        first: side === 'before' ? oldStart : newStart,
        text: rows.flatMap((row) => (row[side] === undefined ? [] : [row.text])).join('\n'),
      });
    });
  });
  return {
    name: now ?? was,
    was: now === undefined || was === now ? undefined : was,
    note: patch.isBinary === true ? 'binary' : hunks.length === 0 ? 'noLines' : undefined,
    state:
      patch.isCreate === true || oldFileName === NOWHERE
        ? 'created'
        : patch.isDelete === true || newFileName === NOWHERE
          ? 'deleted'
          : undefined,
    blocks,
    scraps,
    added: count(all, 'after'),
    removed: count(all, 'before'),
  };
}

/** The files of a patch, as `diff -u` and `git diff` write it. Undefined for a text that is none. */
export function patchOf(patch: string): FileDiff[] | undefined {
  if (patch.trim() === '') return [];
  try {
    const found = parsePatch(patch).filter(
      ({ hunks, oldFileName }) => hunks.length > 0 || oldFileName !== undefined,
    );
    return found.length === 0 ? undefined : found.map(fileOf);
  } catch {
    // Cut off, or changed by hand: whoever draws it shows the text as it is
    return undefined;
  }
}

/** The pieces of a line, cut where changed words begin and end. */
export function piecesOf({ text, changed }: Row, colors: Line | undefined): readonly DrawnPiece[] {
  const line = colors ?? [{ text }];
  if (changed === undefined || changed.length === 0) return line;
  const pieces: DrawnPiece[] = [];
  let start = 0;
  line.forEach((piece) => {
    const end = start + piece.text.length;
    let at = start;
    changed.forEach(([from, to]) => {
      const [first, last] = [Math.max(from, at), Math.min(to, end)];
      if (first >= last) return;
      if (first > at) pieces.push({ ...piece, text: text.slice(at, first) });
      pieces.push({ ...piece, text: text.slice(first, last), isChanged: true });
      at = last;
    });
    if (at < end) pieces.push({ ...piece, text: text.slice(at, end) });
    start = end;
  });
  return pieces;
}
