/** The check before a release that every file a package promises is there. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { missingFiles } from '../../scripts/release/releaseFiles';

const root = join(import.meta.dir, '../..');
let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-files-'));
  await Bun.write(join(dir, 'src/a.ts'), '');
});
afterAll(() => rm(dir, { recursive: true, force: true }));

test('the core package has every file it promises, written as a path or as a pattern', async () => {
  const { files } = (await Bun.file(join(root, 'package.json')).json()) as { files: string[] };
  expect(files.length).toBeGreaterThan(5);
  expect(await missingFiles(root, files)).toEqual([]);
});

test('a path or a pattern without a file is missing, and what is left out need not be there', async () => {
  expect(await missingFiles(dir, ['src', 'src/*.ts', '/src/a.ts', '!src/{b,c}.ts'])).toEqual([]);
  expect(await missingFiles(dir, ['src/b.ts', 'src/*.tsx', 'src'])).toEqual([
    'src/b.ts',
    'src/*.tsx',
  ]);
});
