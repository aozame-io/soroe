/** What Soroe reads of package.json files: other people's, so any value in them may be wrong. */
import { afterAll, expect, test } from 'bun:test';
import { join } from 'node:path';

import { packageDependencies, packageEntries } from '../../src/compile/bundler/packageJson';
import { packageEntry } from '../../src/compile/bundler/singleCopy';
import { project, removeProjects } from '../support/styleProject';

afterAll(removeProjects);

/** As plain data: the expected values have no brands. */
const entriesOf = (dir: string): unknown => packageEntries(dir);
const packageOf = async (value: unknown): Promise<string> =>
  project({ 'package.json': typeof value === 'string' ? value : JSON.stringify(value) });

test('exports keep every form, and lose only the targets that are none', async () => {
  const exports = {
    '.': { svelte: './a.svelte', default: ['./a.js', './b.js'] },
    './*': './src/*.js',
    './closed/*': null,
  };
  const dir = await packageOf({
    name: '@acme/ui',
    exports: { ...exports, './wrong': 5, './half': { import: true, default: './h.js' } },
  });
  expect(entriesOf(dir)).toEqual({
    name: '@acme/ui',
    exports: { ...exports, './half': { default: './h.js' } },
  });
});

test('a field of the wrong kind counts as missing, and the others stay', async () => {
  const dir = await packageOf({
    name: 5,
    types: './a.d.ts',
    typings: '',
    dependencies: ['vue'],
    devDependencies: { react: '19.0.0' },
  });
  expect(entriesOf(dir)).toEqual({ types: './a.d.ts' });
  expect(packageDependencies(dir)).toEqual({ devDependencies: { react: '19.0.0' } });
});

test('without a package.json that is an object there is nothing to read', async () => {
  const dirs = [await packageOf('{ "name": '), await packageOf('[]'), await project({})];
  expect(dirs.map(entriesOf)).toEqual([{}, {}, {}]);
});

test('a target that a package closes with null is not found, also below a pattern', async () => {
  const root = await project({
    'node_modules/shut/package.json': JSON.stringify({
      name: 'shut',
      exports: { './*': './src/*.js', './inside': null },
    }),
  });
  expect(packageEntry('shut/open', root)).toBe(join(root, 'node_modules/shut/src/open.js'));
  expect(packageEntry('shut/inside', root)).toBeUndefined();
});
