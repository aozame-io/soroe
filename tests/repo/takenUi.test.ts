/** What Soroe takes from Soroe UI (scripts/takenUi.ts). `mise run test:split` runs Soroe in that form. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import pkg from '../../package.json';
import { takenFiles, takenImports, takenPlace, takeUi } from '../../scripts/takenUi';

const work = await mkdtemp(join(tmpdir(), 'soroe-taken-'));
afterAll(() => rm(work, { recursive: true, force: true }));

test('only what the screens use is taken, and never the library for apps', async () => {
  const files = await takenFiles(pkg.files);
  expect(files).toContain('packages/ui/jsx/soroe.ts');
  expect(files).toContain('packages/ui/src/tokens/base.css');
  expect(files).toContain('packages/icons/src/runtime.soroe.ts');
  // Lines that start with `!`
  expect(files).not.toContain('packages/ui/jsx/index.ts');
  expect(files).not.toContain('packages/ui/draw/area.ts');
  expect(files.filter((file) => file.startsWith('packages/ui/jsx/lib/'))).toEqual([]);
  expect(files.filter((file) => takenPlace(file) === undefined)).toEqual([]);
});

test('every name that src/ reads the UI by leads to a file that was taken', async () => {
  const written = await takeUi(work, pkg.files);
  const onDisk = await readdir(join(work, 'vendor'), { recursive: true });
  const targets = Object.values(takenImports(pkg.imports)).filter((to) =>
    /^\.\/vendor\/(?:ui|icons)\//u.test(to),
  );
  expect(targets.length).toBeGreaterThan(10);
  targets.forEach((target) => {
    // The `*` of a name in package.json stands for folders too
    const glob = new Bun.Glob(target.slice(2).replace('*', '**/*'));
    expect(written.some((file) => glob.match(file))).toBe(true);
  });
  expect(onDisk).toContain(join('ui', 'src', 'tokens.css'));
});

test('nothing in it reaches outside: Preact is the one that Soroe ships', async () => {
  const written = await takeUi(work, pkg.files);
  const code = await Promise.all(
    written
      .filter((file) => /\.tsx?$/u.test(file))
      .map(async (file) => ({ file, text: await Bun.file(join(work, file)).text() })),
  );
  const out = code.flatMap(({ file, text }) =>
    [...text.matchAll(/ from '(?<spec>\.[^']+)'/gu)]
      .map((found) => join(file, '..', found.groups?.['spec'] ?? ''))
      .filter((path) => takenPlace(path.replace('vendor', 'packages')) === undefined)
      .map((path) => `${file} -> ${path}`),
  );
  expect(out).toEqual([]);
  expect(code.find(({ file }) => file === 'vendor/icons/src/runtime.soroe.ts')?.text).toContain(
    "from '#preact'",
  );
});

test('names that are not the UI stay as they are', () => {
  expect(takenImports({ '#internal/*': './src/*', '#ui': './packages/ui/src/index.ts' })).toEqual({
    '#internal/*': './src/*',
    '#ui': './vendor/ui/src/index.ts',
  });
  expect(takenPlace('packages/ui-catalog/a.ts')).toBeUndefined();
});
