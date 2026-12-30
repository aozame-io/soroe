/** `test --coverage` pieces without a browser: source maps, V8 ranges, filters and reports. */
import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { writeCoverageHtml } from '../../src/server/coverage/html';
import {
  coverageFilter,
  coverageOptions,
  coverageTable,
  toIstanbul,
  toLcov,
} from '../../src/server/coverage/report';
import { decodeMappings, decodeVlq, inlineSourceMap } from '../../src/server/coverage/sourceMap';
import { addScript, mergeCoverage, type CoverageMap } from '../../src/server/coverage/v8';

test('VLQ and mappings decode to original lines', () => {
  expect(decodeVlq('AAAA')).toEqual([0, 0, 0, 0]);
  expect(decodeVlq('D')).toEqual([-1]);
  expect(decodeVlq('gB')).toEqual([16]);
  expect(() => decodeVlq('!')).toThrow('invalid source map character !');
  // Line 1 maps to source 0 line 1; line 2 to line 3; a 1-field segment is skipped.
  expect(decodeMappings('AAAA,C;AAEA', 'ab\ncd')).toEqual([
    { offset: 0, source: 0, line: 1 },
    { offset: 3, source: 0, line: 3 },
  ]);
  expect(decodeMappings('AAAA;;;AAAA', 'x')).toHaveLength(1);
});

test('inline source maps are read from the end of a chunk', () => {
  const map = { version: 3, sources: ['a.ts', 1], mappings: 'AAAA' };
  const code = `x;\n//# sourceMappingURL=data:application/json;base64,${btoa(JSON.stringify(map))}\n`;
  expect(inlineSourceMap(code)?.sources).toEqual(['a.ts', '']);
  expect(inlineSourceMap('x;')).toBeUndefined();
  const bad = `//# sourceMappingURL=data:application/json;base64,${btoa('{"x":1}')}`;
  expect(inlineSourceMap(bad)).toBeUndefined();
});

test('innermost ranges count; functions are named by their first mapped line', () => {
  const map: CoverageMap = new Map();
  const sourceMap = {
    sources: ['a.ts', 'skip.ts'],
    points: [
      { offset: 0, source: 0, line: 1 },
      { offset: 10, source: 0, line: 2 },
      { offset: 20, source: 0, line: 3 },
      { offset: 40, source: 1, line: 1 },
    ],
  };
  addScript(
    map,
    sourceMap,
    [
      {
        functionName: '',
        isBlockCoverage: true,
        ranges: [{ startOffset: 0, endOffset: 50, count: 1 }],
      },
      {
        functionName: 'f',
        isBlockCoverage: true,
        ranges: [
          { startOffset: 10, endOffset: 30, count: 2 },
          { startOffset: 15, endOffset: 25, count: 0 },
        ],
      },
      {
        functionName: '',
        isBlockCoverage: false,
        ranges: [{ startOffset: 9, endOffset: 12, count: 0 }],
      },
      {
        functionName: 'gone',
        isBlockCoverage: false,
        ranges: [{ startOffset: 45, endOffset: 48, count: 0 }],
      },
      { functionName: 'empty', isBlockCoverage: false, ranges: [] },
    ],
    (s) => (s === 'a.ts' ? '/p/a.ts' : undefined),
  );
  const file = map.get('/p/a.ts');
  expect([...(file?.lines ?? [])]).toEqual([
    [1, 1],
    [2, 2],
    [3, 0],
  ]);
  expect([...(file?.functions.values() ?? [])]).toEqual([
    { name: 'f', line: 2, count: 2 },
    { name: '(anonymous_2)', line: 2, count: 0 },
  ]);
  const total: CoverageMap = new Map();
  mergeCoverage(total, map);
  mergeCoverage(total, map);
  expect(total.get('/p/a.ts')?.lines.get(2)).toBe(4);
  expect(total.get('/p/a.ts')?.functions.get('f:2')?.count).toBe(4);
});

test('the filter keeps project files that are not stories, tests or dependencies', () => {
  const pathOf = coverageFilter(process.cwd());
  expect(pathOf('src/a.ts')).toBe(`${process.cwd()}/src/a.ts`);
  expect(pathOf('a.ts')).toBe(`${process.cwd()}/a.ts`);
  expect(pathOf('src/A.stories.tsx')).toBeUndefined();
  expect(pathOf('node_modules/x/index.js')).toBeUndefined();
  expect(pathOf('../outside.ts')).toBeUndefined();
  expect(pathOf('.')).toBeUndefined();
  // a module a bundler plugin made up (Angular's templates and styles) is no file of the project
  expect(pathOf(`soroe-angular:template:${process.cwd()}/src/a.component.html`)).toBeUndefined();
  expect(pathOf('soroe-angular:style:src/a.component.css')).toBeUndefined();
  const only = coverageFilter(process.cwd(), { include: ['lib/**'], exclude: [] });
  expect(only('lib/x.ts')).toBeDefined();
  expect(only('src/x.ts')).toBeUndefined();
});

test('a project reached through a symlink keeps its files, under the path it was given', async () => {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'soroe-coverage-link-')));
  try {
    await mkdir(join(dir, 'real/src'), { recursive: true });
    await symlink(join(dir, 'real'), join(dir, 'link'), 'junction');
    const root = join(dir, 'link');
    const pathOf = coverageFilter(root);
    // The bundler names the files by their real path
    expect(pathOf(join(dir, 'real/src/a.ts'))).toBe(join(root, 'src/a.ts'));
    expect(pathOf(join(root, 'src/a.ts'))).toBe(join(root, 'src/a.ts'));
    expect(pathOf(join(dir, 'real/src/a.stories.ts'))).toBeUndefined();
    expect(pathOf(join(dir, 'other/a.ts'))).toBeUndefined();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("addon-coverage's istanbul options are read from the addons list", () => {
  expect(coverageOptions([])).toEqual({});
  expect(coverageOptions(['@storybook/addon-coverage'])).toEqual({});
  expect(
    coverageOptions([
      { name: '@storybook/addon-coverage', options: { istanbul: { include: ['src/**'] } } },
    ]),
  ).toEqual({ include: ['src/**'], exclude: undefined });
});

test('lcov, Istanbul JSON and the table', () => {
  const map: CoverageMap = new Map([
    [
      '/p/b.ts',
      {
        lines: new Map([
          [3, 1],
          [1, 0],
        ]),
        functions: new Map([['g:1', { name: 'g', line: 1, count: 0 }]]),
      },
    ],
    ['/p/a.ts', { lines: new Map(), functions: new Map() }],
  ]);
  expect(toLcov(map, '/p')).toBe(
    [
      'SF:a.ts',
      'FNF:0',
      'FNH:0',
      'LF:0',
      'LH:0',
      'end_of_record',
      'SF:b.ts',
      'FN:1,g',
      'FNDA:0,g',
      'FNF:1',
      'FNH:0',
      'DA:1,0',
      'DA:3,1',
      'LF:2',
      'LH:1',
      'end_of_record',
      '',
    ].join('\n'),
  );
  const json = toIstanbul(map) as Record<string, { s: unknown; f: unknown }>;
  expect(json['/p/b.ts']?.s).toEqual({ '0': 0, '1': 1 });
  expect(json['/p/b.ts']?.f).toEqual({ '0': 0 });
  expect(coverageTable(map, '/p').split('\n')).toEqual([
    'File      | % Lines | % Funcs',
    'a.ts      |  100.00 |  100.00',
    'b.ts      |   50.00 |    0.00',
    'All files |   50.00 |    0.00',
  ]);
});

test('the pages: each line with its number, its count and whether it ran; old pages go', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-coverage-'));
  const file = join(dir, 'src/a.ts');
  await Bun.write(file, 'ran();\nif (x < 1) never();\n// note');
  await Bun.write(join(dir, 'out/file-9.html'), 'old');
  const lines = new Map([
    [1, 2],
    [2, 0],
  ]);
  await writeCoverageHtml(
    new Map([[file, { lines, functions: new Map() }]]),
    join(dir, 'out'),
    dir,
  );
  const page = await Bun.file(join(dir, 'out/file-1.html')).text();
  expect(/<table class="source">(?<rows>[\s\S]*)<\/table>/u.exec(page)?.groups?.['rows']).toBe(
    [
      '<tr class="hit"><td>1</td><td>2×</td><td>ran();</td></tr>',
      '<tr class="miss"><td>2</td><td>0×</td><td>if (x &lt; 1) never();</td></tr>',
      '<tr><td>3</td><td></td><td>// note</td></tr>',
    ].join('\n'),
  );
  expect(await Bun.file(join(dir, 'out/index.html')).text()).toContain('50.00% (1/2)');
  expect(await Bun.file(join(dir, 'out/file-9.html')).exists()).toBe(false);
  await rm(dir, { recursive: true, force: true });
});
