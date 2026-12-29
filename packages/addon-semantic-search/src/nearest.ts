/** The rows whose meaning is nearest to what was asked, at most one of each group. */
export function nearest<T>(
  asked: Float32Array,
  /** Rows × `asked.length` (./embedAll.ts). */
  vectors: Int8Array,
  rows: readonly T[],
  { count, groupOf }: { count: number; groupOf: (row: T) => string },
): T[] {
  const size = asked.length;
  const ranked = rows
    .map((row, at) => ({
      row,
      near: asked.reduce((sum, value, i) => sum + value * (vectors[at * size + i] ?? 0), 0),
    }))
    .toSorted((a, b) => b.near - a.near);
  const groups = new Map<string, T>();
  ranked.forEach(({ row }) => {
    const group = groupOf(row);
    if (!groups.has(group)) groups.set(group, row);
  });
  return [...groups.values()].slice(0, count);
}
