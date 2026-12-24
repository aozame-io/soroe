/** Which removed line became which added one: they stand side by side, and their words are compared. */

/** Looking at each line with each other one takes time: in a longer change they stand in their order. */
const MOST_LOOKED_AT = 10_000;
/** Two lines that share less than this are not the same line. */
const LEAST_ALIKE = 0.5;

const piecesOf = (text: string): Map<string, number> => {
  const pieces = new Map<string, number>();
  for (const [piece] of text.matchAll(/[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu))
    pieces.set(piece, (pieces.get(piece) ?? 0) + 1);
  return pieces;
};
const sizeOf = (pieces: ReadonlyMap<string, number>): number =>
  [...pieces.values()].reduce((sum, count) => sum + count, 0);

/** From 0 for nothing in common to 1 for the same words, wherever they stand. */
function alike(one: ReadonlyMap<string, number>, other: ReadonlyMap<string, number>): number {
  let shared = 0;
  for (const [piece, count] of one) shared += Math.min(count, other.get(piece) ?? 0);
  const all = sizeOf(one) + sizeOf(other);
  return all === 0 ? 0 : (2 * shared) / all;
}

/** Both columns of a change, in order: lines alike beside each other, the rest where there is room. */
export function pairsOf<T extends { text: string }>(
  removed: readonly T[],
  added: readonly T[],
): [before: T | undefined, after: T | undefined][] {
  const [rows, columns] = [removed.length, added.length];
  const pairs: [T | undefined, T | undefined][] = [];
  const fill = (from: number, to: number, first: number, last: number): void => {
    for (let at = 0; at < Math.max(to - from, last - first); at += 1)
      pairs.push([
        from + at < to ? removed[from + at] : undefined,
        first + at < last ? added[first + at] : undefined,
      ]);
  };
  if (rows * columns > MOST_LOOKED_AT || rows * columns === 0) {
    fill(0, rows, 0, columns);
    return pairs;
  }
  const [one, other] = [removed, added].map((lines) => lines.map(({ text }) => piecesOf(text)));
  const score = (row: number, column: number): number => {
    const [a, b] = [one?.[row], other?.[column]];
    const value = a === undefined || b === undefined ? 0 : alike(a, b);
    return value < LEAST_ALIKE ? 0 : value;
  };
  // The best sum from each place on: a pair here, or without one of the two lines
  const width = columns + 1;
  const best = new Float64Array((rows + 1) * width);
  const scores = new Float64Array((rows + 1) * width);
  const get = (table: Float64Array, row: number, column: number): number =>
    table[row * width + column] ?? 0;
  for (let row = rows - 1; row >= 0; row -= 1)
    for (let column = columns - 1; column >= 0; column -= 1) {
      const own = score(row, column);
      scores[row * width + column] = own;
      best[row * width + column] = Math.max(
        own === 0 ? 0 : own + get(best, row + 1, column + 1),
        get(best, row + 1, column),
        get(best, row, column + 1),
      );
    }
  let [row, column, from, first] = [0, 0, 0, 0];
  while (row < rows && column < columns) {
    const here = get(best, row, column);
    const own = get(scores, row, column);
    if (own > 0 && here === own + get(best, row + 1, column + 1)) {
      fill(from, row, first, column);
      pairs.push([removed[row], added[column]]);
      row += 1;
      column += 1;
      [from, first] = [row, column];
    } else if (here === get(best, row + 1, column)) row += 1;
    else column += 1;
  }
  fill(from, rows, first, columns);
  return pairs;
}
