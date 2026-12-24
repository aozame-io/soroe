/** Where the players of a sequence diagram stand, side by side, so that there is room for all that is written. */
import type { Script, Step } from './script';

/** How wide and high a text is, with its line breaks. */
export type Sizing = (label: string) => { readonly width: number; readonly height: number };

/** From the middle of a player to the line that comes back to it, and how far below it does. */
export const LOOP = { out: 40, down: 24 } as const;
/** Between a player and a note beside it. */
export const ASIDE = 15;
export const NOTE_PAD = 10;
/** How far a note over several players goes beyond the outer ones. */
export const OVER = 25;
const BESIDE_TEXT = 15;
const BETWEEN = 30;

/** Two columns by their numbers, and how far they have to be apart. The one after the last is the margin. */
type Need = readonly [left: number, right: number, room: number];

function needOf(step: Step, columnOf: (id: string) => number, sizing: Sizing): Need[] {
  if (step.kind === 'message') {
    const [a, b] = [columnOf(step.from), columnOf(step.to)];
    const { width } = sizing(step.label);
    if (a === b) return [[a, a + 1, LOOP.out + width + 2 * BESIDE_TEXT]];
    return [[Math.min(a, b), Math.max(a, b), width + 2 * BESIDE_TEXT]];
  }
  if (step.kind !== 'note') return [];
  const at = step.of.map(columnOf);
  const [first, last] = [Math.min(...at), Math.max(...at)];
  const width = sizing(step.label).width + 2 * NOTE_PAD;
  if (step.side === 'right') return [[last, last + 1, width + 2 * ASIDE]];
  if (step.side === 'left') return [[first - 1, first, width + 2 * ASIDE]];
  if (first < last) return [[first, last, width - 2 * OVER]];
  return [
    [first - 1, first, width / 2 + ASIDE],
    [first, first + 1, width / 2 + ASIDE],
  ];
}

/** The middle of each player, by its id. */
export function columnsOf(
  { players, steps }: Script,
  sizing: Sizing,
  widthOf: (id: string) => number,
): Map<string, number> {
  const numbers = new Map(players.map(({ id }, i) => [id, i]));
  const gaps = players
    .slice(1)
    .map(({ id }, i) => (widthOf(players[i]?.id ?? '') + widthOf(id)) / 2 + BETWEEN);
  const needs = steps
    .flatMap((step) => needOf(step, (id) => numbers.get(id) ?? 0, sizing))
    // Beside the first and the last there is all the room of the page
    .filter(([left, right]) => left >= 0 && right < players.length)
    // What is needed between neighbors helps those further apart
    .toSorted((a, b) => a[1] - a[0] - (b[1] - b[0]));
  for (const [left, right, room] of needs) {
    const between = gaps.slice(left, right);
    const missing = room - between.reduce((sum, gap) => sum + gap, 0);
    if (missing > 0)
      for (let i = left; i < right; i += 1) gaps[i] = (gaps[i] ?? 0) + missing / between.length;
  }
  let x = 0;
  return new Map(
    players.map(({ id }, i) => {
      if (i > 0) x += Math.ceil(gaps[i - 1] ?? 0);
      return [id, x];
    }),
  );
}
