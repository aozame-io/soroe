/** What the first paint is told of the stories (src/server/build/firstEntries.ts). */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { firstEntries } from '../../src/server/build/firstEntries';
import { loadConfig } from '../../src/server/config/config';

const made: string[] = [];
afterAll(async () => {
  await Promise.all(made.map((dir) => rm(dir, { recursive: true, force: true })));
});

async function entriesOf(files: Record<string, string>): ReturnType<typeof firstEntries> {
  const root = await mkdtemp(join(tmpdir(), 'soroe-first-'));
  made.push(root);
  await Promise.all(Object.entries(files).map(([path, code]) => Bun.write(join(root, path), code)));
  const config = await loadConfig(root);
  const { index } = await buildIndex(config);
  return firstEntries(config, index);
}

const PAGE = `
export default { title: 'A/Page', parameters: { layout: 'fullscreen' } };
export const Default = {};
export const Small = { parameters: { layout: "centered" } };
`;
const BUTTON = `
// not a parameter: fullscreen
export default { title: 'B/Button' };
export const Plain = {};
export const Bar = { parameters: { docs: {}, layout: 'fullscreen' } };
export const Unknown = { parameters: { layout } };
`;

test('the story shown first, and those that fill the canvas by their file or themselves', async () => {
  const found = await entriesOf({
    'src/Page.stories.ts': PAGE,
    'src/Button.stories.ts': BUTTON,
  });
  expect(found).toEqual({
    first: '/story/b-button--plain',
    full: ['b-button--bar', 'a-page--default'],
  });
});

test('the layout of the project counts where a file says nothing', async () => {
  const found = await entriesOf({
    'src/Page.stories.ts': PAGE,
    'src/Plain.stories.ts': `export default { title: 'C/Plain' };\nexport const One = {};\n`,
    '.soroe/preview.ts': `export default { parameters: { layout: 'fullscreen' } };\n`,
  });
  expect(found.full).toEqual(['a-page--default', 'c-plain--one']);
});
