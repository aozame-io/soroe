/** The structure lint (`mise run lint:arch`, scripts/architecture): what it reports on a small project. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readGraph } from '../../scripts/architecture/graph';
import {
  browserProblems,
  budgetProblems,
  cycleProblems,
  forbiddenProblems,
  layerProblems,
  placeProblems,
  type Problem,
} from '../../scripts/architecture/rules';

const dir = await realpath(await mkdtemp(join(tmpdir(), 'soroe-architecture-')));
afterAll(async () => rm(dir, { recursive: true, force: true }));

let count = 0;
/** The graph of a project made of `files`. */
async function project(files: Record<string, string>) {
  count += 1;
  const root = join(dir, String(count));
  const all = {
    'package.json': JSON.stringify({ name: 'p', imports: { '#internal/*': './src/*' } }),
    ...files,
  };
  await Promise.all(Object.entries(all).map(async ([f, text]) => Bun.write(join(root, f), text)));
  return readGraph(root, ['src/**/*.{ts,tsx}', 'packages/**/*.ts']);
}

/** The first line of each problem: what was found, without the advice. */
const found = (problems: Problem[]): string[] =>
  problems.map((p) => p.message.split('\n')[0] ?? '');

test('reads imports that stay at runtime, through aliases, and leaves type imports out', async () => {
  const graph = await project({
    'src/a.tsx': `import type { T } from './types';
import { type U, b } from '#internal/b';
import './a.css';
import { join } from 'node:path';
import react from 'react';
// Bun.file is only named in a comment
export const a = async (t: T, u: U) => [b, join, react, <i />, await import('./lazy'), t, u];`,
    'src/b.ts': 'export const b = typeof Bun === "undefined" ? 1 : Bun.version; export type U = 1;',
    'src/types.ts': 'export type T = 1;',
    'src/lazy.ts': 'export {};',
    'src/a.css': 'a { color: red }',
  });
  expect(graph.get('src/a.tsx')).toEqual({
    edges: [
      { to: 'src/b.ts', spec: '#internal/b', dynamic: false },
      { to: 'src/a.css', spec: './a.css', dynamic: false },
      { to: 'src/lazy.ts', spec: './lazy', dynamic: true },
    ],
    externals: ['node:path', 'react'],
    usesBun: false,
  });
  expect(graph.get('src/b.ts')?.usesBun).toBe(true);
  expect([...graph.keys()]).toEqual(['src/a.tsx', 'src/b.ts', 'src/lazy.ts', 'src/types.ts']);
});

test('browser code must not reach a file that uses Node or Bun, however far', async () => {
  const graph = await project({
    'src/client/main.ts': "import '../shared';",
    'src/shared.ts': "import './disk'; import './bunny';",
    'src/disk.ts': "import { readFile } from 'node:fs/promises'; export { readFile };",
    'src/bunny.ts': 'export const text = Bun.file("a").text();',
    'src/dev/server.ts': "import 'node:http'; import './disk';",
  });
  const roots = ['src/client/**'];
  expect(found(browserProblems(graph, { roots, known: [] })).toSorted()).toEqual([
    'src/bunny.ts <- src/shared.ts <- src/client/main.ts',
    'src/disk.ts <- src/shared.ts <- src/client/main.ts',
  ]);
  const known = ['src/disk.ts <- src/shared.ts <- src/client/main.ts', 'src/gone.ts <- src/a.ts'];
  expect(found(browserProblems(graph, { roots, known }))).toEqual([
    'src/bunny.ts <- src/shared.ts <- src/client/main.ts',
    'src/gone.ts <- src/a.ts',
  ]);
});

test('import cycles are found; dynamic imports and type imports do not close one', async () => {
  const graph = await project({
    'src/a.ts': "import { b } from './b'; export const a = () => b;",
    'src/b.ts': "import { c } from './c'; export const b = () => c;",
    'src/c.ts': "import { a } from './a'; export const c = () => a;",
    'src/d.ts': "import type { E } from './e'; export const d = (e: E) => e;",
    'src/e.ts': "import { d } from './d'; export type E = 1; export const e = d;",
    'src/f.ts': "import { g } from './g'; export const f = g;",
    'src/g.ts': "export const g = () => import('./f');",
  });
  expect(found(cycleProblems(graph, []))).toEqual(['src/a.ts ⇄ src/b.ts ⇄ src/c.ts']);
  expect(cycleProblems(graph, ['src/c.ts -> src/a.ts'])).toEqual([]);
  expect(found(cycleProblems(graph, ['src/c.ts -> src/a.ts', 'src/x.ts -> src/y.ts']))).toEqual([
    'src/x.ts -> src/y.ts',
  ]);
});

test('a forbidden direction: by folder, only from server files, or unless through an entry', async () => {
  const graph = await project({
    'src/client/preview/p.ts': "import '../manager/m'; import '../shared';",
    'src/client/manager/m.ts': 'export {};',
    'src/client/shared.ts': 'export {};',
    'src/build.ts': "import 'node:fs'; import './client/shared';",
    'src/pure.ts': "import './client/shared';",
    'src/api.ts': 'export {};',
    'packages/x/a.ts': "import '#internal/api'; import '../../src/api';",
  });
  const rule = { why: 'why', known: [] };
  const preview = {
    ...rule,
    name: 'a',
    from: ['src/client/preview/**'],
    to: ['src/client/manager/**'],
  };
  expect(forbiddenProblems(graph, [preview])).toEqual([
    { rule: 'a', message: 'src/client/preview/p.ts -> src/client/manager/m.ts\n    why' },
  ]);
  const server = { ...rule, name: 'b', from: ['src/**'], to: ['src/client/**'], fromServer: true };
  expect(found(forbiddenProblems(graph, [server]))).toEqual([
    'src/build.ts -> src/client/shared.ts',
  ]);
  const entry = { ...rule, name: 'c', from: ['packages/**'], to: ['src/**'], allowSpec: /^#/u };
  expect(found(forbiddenProblems(graph, [entry]))).toEqual(['packages/x/a.ts -> src/api.ts']);
  const except = { ...server, fromServer: false, exceptFrom: ['src/client/**', 'src/pure.ts'] };
  expect(found(forbiddenProblems(graph, [except]))).toEqual([
    'src/build.ts -> src/client/shared.ts',
  ]);
  const entries = { ...server, fromServer: false, exceptTo: ['src/client/shared.ts'] };
  expect(found(forbiddenProblems(graph, [entries]))).toEqual([
    'src/client/preview/p.ts -> src/client/manager/m.ts',
  ]);
  // a listed place passes, and a listed place that is gone is reported
  const known = ['src/client/preview/p.ts -> src/client/manager/m.ts', 'src/old.ts -> src/gone.ts'];
  expect(found(forbiddenProblems(graph, [{ ...preview, known }]))).toEqual([
    'src/old.ts -> src/gone.ts',
  ]);
});

test('layers: a folder imports only the folders listed before it', async () => {
  const graph = await project({
    'src/csf/read.ts': "import '../guards'; import '../story/run';",
    'src/story/run.ts':
      "import '../csf/read'; import '../client/manager/ui'; import '../client/channel';",
    'src/client/channel.ts': 'export {};',
    'src/client/manager/ui.ts':
      "import '../channel'; export const lazy = () => import('../../tools/t');",
    'src/tools/t.ts': "import '../story/run';",
    'src/guards.ts': "import './tools/t';",
  });
  const layers = { base: 'src', nested: ['client'], known: [] };
  const order = ['csf', 'client', 'story', 'client/manager', 'tools'];
  expect(found(layerProblems(graph, { ...layers, order }))).toEqual([
    'csf -> story（src/csf/read.ts -> src/story/run.ts）',
    'story -> client/manager（src/story/run.ts -> src/client/manager/ui.ts）',
  ]);
  const known = ['csf -> story', 'story -> client/manager', 'csf -> tools'];
  expect(found(layerProblems(graph, { ...layers, order, known }))).toEqual(['csf -> tools']);
  // a folder that is not in the order, and a name in the order that has no files
  expect(
    found(layerProblems(graph, { ...layers, order: ['old', 'csf', 'client', 'story', 'tools'] })),
  ).toEqual([
    'src/client/manager/ が層の並びに無い',
    'src/old/ はもう無い',
    'csf -> story（src/csf/read.ts -> src/story/run.ts）',
  ]);
});

test('layers: a shared file is readable from below, and an entry file may read upward', async () => {
  const graph = await project({
    'src/csf/read.ts': "import '../addons/themes/shared'; import '../addons/themes/panel';",
    'src/addons/themes/shared.ts': 'export {};',
    'src/addons/themes/panel.ts': 'export {};',
    'src/vite/worker.ts': "import '../config/load';",
    'src/vite/plugin.ts': "import '../config/load'; import './used';",
    'src/vite/used.ts': 'export {};',
    'src/config/load.ts': 'export {};',
  });
  const layers = {
    base: 'src',
    nested: [],
    order: ['csf', 'vite', 'config', 'addons'],
    known: [],
    shared: ['src/addons/*/shared.ts'],
  };
  expect(found(layerProblems(graph, { ...layers, entries: ['src/vite/worker.ts'] }))).toEqual([
    'csf -> addons（src/csf/read.ts -> src/addons/themes/panel.ts）',
    'vite -> config（src/vite/plugin.ts -> src/config/load.ts）',
  ]);
  // an entry that is gone, and one that something imports
  const entries = ['src/vite/gone.ts', 'src/vite/used.ts'];
  expect(found(layerProblems(graph, { ...layers, entries })).slice(2)).toEqual([
    'src/vite/gone.ts はもう無い',
    'src/vite/used.ts は入口なのに import されている',
  ]);
});

test('a folder holds a limited number of files; a ceiling that is no longer needed is reported', () => {
  const files = [
    'src/a.ts',
    'src/b.ts',
    'src/c.ts',
    'src/x/a.ts',
    'src/x/b.ts',
    'tests/a.ts',
    'top.ts',
  ];
  const budgets = { base: ['src', 'src/**'], max: 2, over: {} };
  expect(found(budgetProblems(files, budgets))).toEqual(['src/ に 3 ファイル（上限 2）']);
  expect(budgetProblems(files, { ...budgets, over: { src: 3 } })).toEqual([]);
  expect(found(budgetProblems(files, { ...budgets, over: { src: 3, 'src/x': 9 } }))).toEqual([
    'src/x/ はもう 2 ファイル以下（上限 9 は要らない）',
  ]);
});

test('a file in a place that is not for it is reported with the rule of the place', () => {
  const places = [{ files: ['tests/*.test.{ts,tsx}'], why: 'into a topic folder' }];
  const files = ['tests/a.test.ts', 'tests/dom.ts', 'tests/dev/b.test.ts', 'tests/c.test.tsx'];
  expect(placeProblems(files, places)).toEqual([
    { rule: 'places', message: 'tests/a.test.ts\n    into a topic folder' },
    { rule: 'places', message: 'tests/c.test.tsx\n    into a topic folder' },
  ]);
});

test('the command itself looks at the tests: one put directly in tests/ fails it', async () => {
  const root = join(dir, 'command');
  await Promise.all(
    ['package.json', 'src/a.ts', 'tests/loose.test.ts', 'tests/dev/kept.test.ts'].map(async (f) =>
      Bun.write(join(root, f), f.endsWith('.json') ? '{}' : 'export {};'),
    ),
  );
  const script = join(import.meta.dir, '../../scripts/architecture.ts');
  const { exitCode, stderr } = Bun.spawnSync([process.execPath, script], { cwd: root });
  expect(exitCode).toBe(1);
  const places = stderr
    .toString()
    .split('\n')
    .filter((line) => line.startsWith('✗ places'));
  expect(places).toEqual(['✗ places: tests/loose.test.ts']);
});
