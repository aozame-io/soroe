/** Titles, names and descriptions of story files that are too long: cut, and told with the file and the place. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import type { ResolvedConfig } from '../../src/server/config/resolvedConfig';

const long = (length: number): string => 'x'.repeat(length);
let root: string;
let config: ResolvedConfig;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-shown-'));
  await Bun.write(
    join(root, 'src/Long.stories.ts'),
    `/** ${long(20_001)} */
export default { id: 'long', title: '${long(501)}', tags: ['autodocs'] };
export const One = {};
/** ${long(20_002)} */
export const Two = { name: '${long(502)}' };
`,
  );
  await Bun.write(
    join(root, 'src/Edge.stories.ts'),
    `/** ${long(20_000)} */
export default { title: '${long(500)}' };
export const Fits = { name: '${long(500)}' };
`,
  );
  await Bun.write(
    join(root, 'src/Id.stories.ts'),
    `export default { id: '${long(1001)}', title: 'Id' };\nexport const A = {};\n`,
  );
  await Bun.write(join(root, 'docs/page.md'), `---\nname: ${long(503)}\n---\nHello\n`);
  config = await loadConfig(root);
});
afterAll(() => rm(root, { recursive: true, force: true }));

test('each one is told once, and what is exactly at the limit is not', async () => {
  const { notes, errors } = await buildIndex(config);
  expect(errors).toEqual([]);
  expect(notes.toSorted()).toEqual([
    'docs/page.md: name has 503 characters and was cut to 500',
    'src/Id.stories.ts: has an entry that is not shown: its id has 1004 characters, at most 1000 are allowed',
    'src/Long.stories.ts: Two.description has 20002 characters and was cut to 20000',
    'src/Long.stories.ts: Two.name has 502 characters and was cut to 500',
    'src/Long.stories.ts: description has 20001 characters and was cut to 20000',
    'src/Long.stories.ts: title has 501 characters and was cut to 500',
  ]);
  // Also when the files come from the cache
  const again = await buildIndex(config);
  expect(again.notes).toEqual(notes);
});

test('the index has the cut texts under the same ids', async () => {
  const { index } = await buildIndex(config);
  const two = index.entries['long--two'];
  expect(two?.title).toBe(`${long(499)}…`);
  expect(two?.name).toBe(`${long(499)}…`);
  expect(two?.description).toContain(`${long(19_999)}…`);
  expect(index.entries[`${long(500)}--fits`]?.name).toBe(long(500));
});
