/**
 * `soroe test --coverage`: which files count, and the reports (lcov, Istanbul JSON for
 * `nyc report` and other tools, and a table on the terminal).
 */
import { mkdir } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';

import type { AddonEntry } from '../define';
import { isRecord, stringArray } from '../guards';
import { writeCoverageHtml } from './html';
import type { CoverageMap, FileCoverage } from './v8';

/** The options of `@storybook/addon-coverage` that apply here (`istanbul.include` / `exclude`). */
export type CoverageFilter = { include?: string[] | undefined; exclude?: string[] | undefined };

/** `options.istanbul.include` / `exclude` of a listed `@storybook/addon-coverage`. */
export function coverageOptions(addons: AddonEntry[]): CoverageFilter {
  const entry = addons.find(
    (a) => typeof a !== 'string' && a.name === '@storybook/addon-coverage',
  );
  const istanbul = typeof entry === 'string' ? undefined : entry?.options?.['istanbul'];
  if (!isRecord(istanbul)) return {};
  return { include: stringArray(istanbul['include']), exclude: stringArray(istanbul['exclude']) };
}

/** As `@storybook/addon-coverage`: stories, docs, tests and the catalog's own folder are left out. */
const DEFAULT_EXCLUDE = [
  '**/node_modules/**',
  '**/*.stories.*',
  '**/*.story.*',
  '**/*.mdx',
  '**/*.{test,spec}.*',
  '**/__tests__/**',
  '**/__mocks__/**',
  '**/.soroe/**',
  '**/.storybook/**',
  '**/coverage/**',
];

/**
 * Turns a source of a chunk's map into a path to report, if it counts. Bun writes the sources
 * relative to the working directory of the build (this process), not to the project.
 */
export function coverageFilter(
  root: string,
  filter: CoverageFilter = {},
): (source: string) => string | undefined {
  const include = (filter.include ?? ['**']).map((g) => new Bun.Glob(g));
  const exclude = (filter.exclude ?? DEFAULT_EXCLUDE).map((g) => new Bun.Glob(g));
  return (source) => {
    const path = resolve(source);
    const rel = relative(root, path);
    if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return undefined;
    // Globs see `/` on every OS, and a leading `**/` matches files at the top too.
    const posix = rel.replaceAll('\\', '/');
    const matches = (glob: Bun.Glob): boolean =>
      glob.match(posix) || glob.match(`./${posix}`) || glob.match(`x/${posix}`);
    if (!include.some((g) => matches(g)) || exclude.some((g) => matches(g))) return undefined;
    return path;
  };
}

export type CoverageResult = {
  /** The terminal table of covered lines and functions per file. */
  table: string;
  /** Covered lines of all files, in percent. */
  lines: number;
};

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

/** `lcov.info`, the format most coverage services and editors read. */
export function toLcov(map: CoverageMap): string {
  return sorted(map)
    .map(([path, file]) => {
      const fns = [...file.functions.values()].toSorted((a, b) => a.line - b.line);
      const lines = [...file.lines].toSorted(([a], [b]) => a - b);
      const t = totalsOf(file);
      return [
        `SF:${path}`,
        ...fns.map((f) => `FN:${String(f.line)},${f.name}`),
        ...fns.map((f) => `FNDA:${String(f.count)},${f.name}`),
        `FNF:${String(t.functions[1])}`,
        `FNH:${String(t.functions[0])}`,
        ...lines.map(([line, count]) => `DA:${String(line)},${String(count)}`),
        `LF:${String(t.lines[1])}`,
        `LH:${String(t.lines[0])}`,
        'end_of_record',
      ].join('\n');
    })
    .join('\n')
    .concat('\n');
}

const span = (line: number) => ({
  start: { line, column: 0 },
  end: { line, column: Number.MAX_SAFE_INTEGER },
});

/** Istanbul's `coverage-final.json` shape (one statement per line), like `coverage-storybook.json`. */
export function toIstanbul(map: CoverageMap): Record<string, unknown> {
  return Object.fromEntries(
    sorted(map).map(([path, file]) => {
      const lines = [...file.lines].toSorted(([a], [b]) => a - b);
      const fns = [...file.functions.values()].toSorted((a, b) => a.line - b.line);
      return [
        path,
        {
          path,
          statementMap: Object.fromEntries(lines.map(([line], i) => [String(i), span(line)])),
          s: Object.fromEntries(lines.map(([, count], i) => [String(i), count])),
          fnMap: Object.fromEntries(
            fns.map((f, i) => [
              String(i),
              { name: f.name, line: f.line, decl: span(f.line), loc: span(f.line) },
            ]),
          ),
          f: Object.fromEntries(fns.map((f, i) => [String(i), f.count])),
          branchMap: {},
          b: {},
        },
      ];
    }),
  );
}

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

/** The terminal table: each file's line and function coverage, then all files. */
export function coverageTable(map: CoverageMap, root: string): string {
  const rows = sorted(map).map(([path, file]) => {
    const t = totalsOf(file);
    return [relative(root, path), percent(t.lines), percent(t.functions)];
  });
  const all = allTotals(map);
  const table = [
    ['File', '% Lines', '% Funcs'],
    ...rows,
    ['All files', percent(all.lines), percent(all.functions)],
  ];
  const width = Math.max(...table.map((r) => r[0]?.length ?? 0));
  return table
    .map(([file = '', lines = '', funcs = '']) =>
      [file.padEnd(width), lines.padStart(7), funcs.padStart(7)].join(' | '),
    )
    .join('\n');
}

/** Writes `lcov.info` and `coverage-storybook.json` (and with `html`, pages) into `dir`. */
export async function writeCoverage(
  map: CoverageMap,
  dir: string,
  root: string,
  html = false,
): Promise<CoverageResult> {
  await mkdir(dir, { recursive: true });
  await Bun.write(join(dir, 'lcov.info'), toLcov(map));
  await Bun.write(join(dir, 'coverage-storybook.json'), JSON.stringify(toIstanbul(map)));
  if (html) await writeCoverageHtml(map, dir, root);
  return { table: coverageTable(map, root), lines: Number(percent(allTotals(map).lines)) };
}
