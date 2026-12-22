/** The list of components in the catalog says what is really there. */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import { GROUPS } from '../docs/componentList';

const ui = join(import.meta.dir, '..');
const all = Object.values(GROUPS).flat();

test('each component that the list has is exported', async () => {
  const texts = await Promise.all(
    ['jsx/index.ts', 'jsx/soroe.ts'].map((file) => Bun.file(join(ui, file)).text()),
  );
  const exported = new Set(texts.join('\n').match(/\b[A-Z]\w+/gu));
  const have = all.flatMap((part) => part.have ?? []);
  expect(have.length).toBeGreaterThan(20);
  expect(have.filter((name) => !exported.has(name))).toEqual([]);
});

test('the page shows every group, and no title twice', async () => {
  const page = await Bun.file(join(ui, 'docs/Components.mdx')).text();
  const shown = [...page.matchAll(/componentTable\('(?<group>[^']+)'\)/gu)].map(
    (m) => m.groups?.['group'],
  );
  expect(shown).toEqual(Object.keys(GROUPS));
  expect(new Set(all.map((part) => part.title)).size).toBe(all.length);
});
