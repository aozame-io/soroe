/** The known name that a mistyped option or command most likely meant. */

/** How many edits (a letter added, dropped or replaced, or two neighbours swapped) turn `a` into `b`. */
export function editDistance(a: string, b: string): number {
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  const at = (i: number, j: number): number => rows[i]?.[j] ?? 0;
  // oxlint-disable-next-line no-restricted-syntax -- each row of the table is made from the two rows before it
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    rows.push(row);
    // oxlint-disable-next-line no-restricted-syntax -- as above, from the cell before it
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      row.push(
        Math.min(
          at(i - 1, j - 1) + (same ? 0 : 1),
          at(i - 1, j) + 1,
          at(i, j - 1) + 1,
          swapped ? at(i - 2, j - 2) + 1 : Infinity,
        ),
      );
    }
  }
  return at(a.length, b.length);
}

/** Letters only, so `--max-workers`, `--maxWorkers` and `--MaxWorkers` are one name. */
const plain = (name: string): string => name.toLowerCase().replaceAll(/[^a-z0-9]/gu, '');

/**
 * The known name a mistyped one most likely meant: the same letters in another spelling, or at
 * most 2 edits away (1 for a name of up to 4 letters, where 2 edits reach unrelated words).
 */
export function closest(name: string, known: readonly string[]): string | undefined {
  const wanted = plain(name);
  if (wanted === '') return undefined;
  const limit = wanted.length <= 4 ? 1 : 2;
  let best: string | undefined;
  let bestDistance = limit + 1;
  known.forEach((candidate) => {
    const distance = editDistance(wanted, plain(candidate));
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  });
  return best;
}
