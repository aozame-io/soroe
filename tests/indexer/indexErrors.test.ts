/** What the index says about a stories file it cannot read: the file, the place, the reason. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';

const roots: string[] = [];
afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
});

test('a syntax error is named with its line and column, and the other files stay', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-index-errors-'));
  roots.push(root);
  await Bun.write(
    join(root, 'src/bad.stories.ts'),
    'export default {};\nexport const A = { args: { x: } };\n',
  );
  await Bun.write(join(root, 'src/nometa.stories.ts'), 'export const A = {};\n');
  await Bun.write(
    join(root, 'src/good.stories.ts'),
    "export default { title: 'Good' };\nexport const A = {};\n",
  );
  const { index, errors } = await buildIndex(await loadConfig(root));
  const [bad, noMeta, ...rest] = errors.toSorted();
  expect(bad).toMatch(/^src\/bad\.stories\.ts:2:31: Unexpected \}/u);
  expect(noMeta).toMatch(/^src\/nometa\.stories\.ts: CSF: missing default export/u);
  expect(rest).toEqual([]);
  expect(Object.keys(index.entries)).toEqual(['good--a']);
});
