/**
 * Covered lines and functions as numbers: of one file and of all files. Both the text reports
 * (report.ts) and the HTML report (html.ts) count with these.
 */
import type { CoverageMap, FileCoverage } from './v8';

export type Totals = { lines: [number, number]; functions: [number, number] };

export function totalsOf(file: FileCoverage): Totals {
  const lines = [...file.lines.values()];
  const functions = [...file.functions.values()];
  return {
    lines: [lines.filter((c) => c > 0).length, lines.length],
    functions: [functions.filter((f) => f.count > 0).length, functions.length],
  };
}

export function percent([hit, found]: [number, number]): string {
  return found === 0 ? '100.00' : ((hit / found) * 100).toFixed(2);
}

export const sorted = (map: CoverageMap): [string, FileCoverage][] =>
  [...map].toSorted(([a], [b]) => a.localeCompare(b));

/** Both numbers of all files together. */
export const allTotals = (map: CoverageMap): Totals =>
  sorted(map).reduce<Totals>(
    (sum, [, file]) => {
      const t = totalsOf(file);
      return {
        lines: [sum.lines[0] + t.lines[0], sum.lines[1] + t.lines[1]],
        functions: [sum.functions[0] + t.functions[0], sum.functions[1] + t.functions[1]],
      };
    },
    { lines: [0, 0], functions: [0, 0] },
  );
