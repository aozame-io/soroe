/** The check before a release that every file a package promises is there. */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { filesPresent } from '../scripts/releasePackages';

const root = join(import.meta.dir, '..');
let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-files-'));
  await Bun.write(join(dir, 'src/a.ts'), '');
});
afterAll(() => rm(dir, { recursive: true, force: true }));

/** What is reported as missing for these `files`. */
async function missing(...files: string[]): Promise<string[]> {
  await Bun.write(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'x', version: '1.0.0', files }),
  );
  const said = spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    const ok = await filesPresent([dir]);
    const lines = said.mock.calls.map(([line]) => /files の (\S+) が無い/u.exec(String(line))?.[1]);
    expect(ok).toBe(lines.length === 0);
    return lines.map(String);
  } finally {
    said.mockRestore();
  }
}

test('the core package has every file it promises, written as a path or as a pattern', async () => {
  expect(await filesPresent([root])).toBe(true);
});

test('a path or a pattern without a file is missing, and what is left out need not be there', async () => {
  expect(await missing('src', 'src/*.ts', '/src/a.ts', '!src/{b,c}.ts')).toEqual([]);
  expect(await missing('src/b.ts', 'src/*.tsx', 'src')).toEqual(['src/b.ts', 'src/*.tsx']);
});
