/**
 * `soroe test --coverage`: which files count, and the reports (lcov, Istanbul JSON for
 * `nyc report` and other tools, and a table on the terminal).
 */
import { realpathSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';

import type { AddonEntry } from '../../shared/options/define';
import { isRecord, stringArray } from '../../shared/guards';
import { writeCoverageHtml } from './html';
import { allTotals, percent, sorted, totalsOf } from './totals';
import type { CoverageMap } from './v8';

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
 * A module that a bundler plugin made up (`namespace:path`, such as the templates and styles the
 * Angular plugin turns into modules). It is no file on disk. A Windows drive (`C:`) is one letter.
 */
const VIRTUAL = /^[a-z][\w.+-]+:/iu;

/** `path` as seen from `root`, or undefined when it is not inside. */
function inside(root: string, path: string): string | undefined {
  const rel = relative(root, path);
  return rel === '' || rel.startsWith('..') || isAbsolute(rel) ? undefined : rel;
}

/**
 * Turns a source of a chunk's map into a path to report, if it counts. Bun writes the sources
 * relative to the working directory of the build (this process), not to the project, and by their
 * real path: a project behind a symlink is matched by that too, and reported under `root`.
 */
export function coverageFilter(
  root: string,
  filter: CoverageFilter = {},
): (source: string) => string | undefined {
  const realRoot = realpathSync(root);
  const include = (filter.include ?? ['**']).map((g) => new Bun.Glob(g));
  const exclude = (filter.exclude ?? DEFAULT_EXCLUDE).map((g) => new Bun.Glob(g));
  return (source) => {
    if (VIRTUAL.test(source)) return undefined;
    const path = resolve(source);
    const rel = inside(root, path) ?? inside(realRoot, path);
    if (rel === undefined) return undefined;
    // Globs see `/` on every OS, and a leading `**/` matches files at the top too.
    const posix = rel.replaceAll('\\', '/');
    const matches = (glob: Bun.Glob): boolean =>
      glob.match(posix) || glob.match(`./${posix}`) || glob.match(`x/${posix}`);
    if (!include.some((g) => matches(g)) || exclude.some((g) => matches(g))) return undefined;
    return resolve(root, rel);
  };
}

export type CoverageResult = {
  /** The terminal table of covered lines and functions per file. */
  table: string;
  /** Covered lines of all files, in percent. */
  lines: number;
};

/**
 * `lcov.info`, the format most coverage services and editors read. Files are named from `root`,
 * as in the lcov of Vitest (and so of Storybook's Vitest addon): services match those names
 * against the repository, where a full path of the machine that ran the tests means nothing.
 */
export function toLcov(map: CoverageMap, root: string): string {
  return sorted(map)
    .map(([path, file]) => {
      const fns = [...file.functions.values()].toSorted((a, b) => a.line - b.line);
      const lines = [...file.lines].toSorted(([a], [b]) => a - b);
      const t = totalsOf(file);
      return [
        `SF:${relative(root, path)}`,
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
  await Bun.write(join(dir, 'lcov.info'), toLcov(map, root));
  await Bun.write(join(dir, 'coverage-storybook.json'), JSON.stringify(toIstanbul(map)));
  if (html) await writeCoverageHtml(map, dir, root);
  return { table: coverageTable(map, root), lines: Number(percent(allTotals(map).lines)) };
}
