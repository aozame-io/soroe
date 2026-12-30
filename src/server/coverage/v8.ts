/**
 * Turns Chrome's precise (V8 block) coverage of one built chunk into line and function counts of
 * the original files, through the chunk's inline source map.
 */
import type { DecodedMap, MappedPoint } from './sourceMap';

type V8Range = { startOffset: number; endOffset: number; count: number };
export type V8Function = { functionName: string; ranges: V8Range[]; isBlockCoverage: boolean };

type FunctionCount = { name: string; line: number; count: number };
/** Counts of one original file: by line, and by function (`name:line`). */
export type FileCoverage = { lines: Map<number, number>; functions: Map<string, FunctionCount> };
/** Original file (absolute path) → its counts, summed over every page and chunk. */
export type CoverageMap = Map<string, FileCoverage>;

function fileOf(map: CoverageMap, path: string): FileCoverage {
  const existing = map.get(path);
  if (existing !== undefined) return existing;
  const created: FileCoverage = { lines: new Map(), functions: new Map() };
  map.set(path, created);
  return created;
}

/** Count of each point: the innermost range around it (V8 nests block ranges in function ranges). */
function pointCounts(points: MappedPoint[], functions: V8Function[]): (number | undefined)[] {
  const ranges = functions
    .flatMap((f) => f.ranges)
    .toSorted(
      (a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset,
    );
  const stack: V8Range[] = [];
  let next = 0;
  return points.map(({ offset }) => {
    // oxlint-disable-next-line no-restricted-syntax -- opens the ranges up to this point, however many there are
    for (let range = ranges[next]; range !== undefined && range.startOffset <= offset; ) {
      // oxlint-disable-next-line no-restricted-syntax -- closes the ranges that end before it, however many there are
      while ((stack.at(-1)?.endOffset ?? Infinity) <= range.startOffset) stack.pop();
      stack.push(range);
      next += 1;
      range = ranges[next];
    }
    // oxlint-disable-next-line no-restricted-syntax -- as above
    while ((stack.at(-1)?.endOffset ?? Infinity) <= offset) stack.pop();
    return stack.at(-1)?.count;
  });
}

/** Index of the first point at or after `offset` (points are in offset order). */
function firstPointFrom(points: MappedPoint[], offset: number): number {
  let lo = 0;
  let hi = points.length;
  // oxlint-disable-next-line no-restricted-syntax -- binary search
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((points[mid]?.offset ?? Infinity) < offset) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Adds one chunk's coverage to `map`. `pathOf` turns a source of the map into the absolute path of
 * a file to report, or undefined to leave it out (dependencies, stories, the catalog's own code).
 */
export function addScript(
  map: CoverageMap,
  sourceMap: DecodedMap,
  functions: V8Function[],
  pathOf: (source: string) => string | undefined,
): void {
  const paths = sourceMap.sources.map((s) => pathOf(s));
  const { points } = sourceMap;
  pointCounts(points, functions).forEach((count, i) => {
    const point = points[i];
    const path = point === undefined ? undefined : paths[point.source];
    if (point === undefined || path === undefined || count === undefined) return;
    const { lines } = fileOf(map, path);
    lines.set(point.line, Math.max(lines.get(point.line) ?? 0, count));
  });
  functions.forEach((fn) => {
    const [whole] = fn.ranges;
    // The chunk's own top level is not a function of any source file.
    if (whole === undefined || (whole.startOffset === 0 && fn.functionName === '')) return;
    const point = points[firstPointFrom(points, whole.startOffset)];
    const path = point === undefined ? undefined : paths[point.source];
    if (point === undefined || path === undefined || point.offset >= whole.endOffset) return;
    const name = fn.functionName === '' ? `(anonymous_${String(point.line)})` : fn.functionName;
    const key = `${name}:${String(point.line)}`;
    const { functions: counts } = fileOf(map, path);
    const seen = counts.get(key);
    counts.set(key, { name, line: point.line, count: (seen?.count ?? 0) + whole.count });
  });
}

/** Adds the counts of `from` to `into` (another page ran the same chunks). */
export function mergeCoverage(into: CoverageMap, from: CoverageMap): void {
  from.forEach((file, path) => {
    const target = fileOf(into, path);
    file.lines.forEach((count, line) => {
      target.lines.set(line, (target.lines.get(line) ?? 0) + count);
    });
    file.functions.forEach((fn, key) => {
      const seen = target.functions.get(key);
      target.functions.set(key, { ...fn, count: (seen?.count ?? 0) + fn.count });
    });
  });
}
