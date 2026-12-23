/** The list of components in the catalog says what is really there. */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import { loadConfig } from '../../../src/config/config';
import { buildIndex } from '../../../src/indexer/indexer';
import { collectManifest } from '../../../src/manifest/build';
import { GROUPS } from '../docs/componentList';

const catalog = join(import.meta.dir, '..');
const ui = join(catalog, '../ui');
const all = Object.values(GROUPS).flat();

/** A file and those it gives out whole (`export * from './lib/indexFrame'`). */
async function withParts(file: string): Promise<string> {
  const text = await Bun.file(join(ui, 'jsx', file)).text();
  const parts = [...text.matchAll(/^export \* from '\.\/(?<part>[^']+)';$/gmu)];
  const texts = await Promise.all(
    parts.map((m) => Bun.file(join(ui, 'jsx', `${m.groups?.['part'] ?? ''}.ts`)).text()),
  );
  return [text, ...texts].join('\n');
}

test('each component that the list has is exported', async () => {
  const texts = await Promise.all(['index.ts', 'soroe.ts'].map(withParts));
  const exported = new Set(texts.join('\n').match(/\b[A-Z]\w+/gu));
  const have = all.flatMap((part) => part.have ?? []);
  expect(have.length).toBeGreaterThan(20);
  expect(have.filter((name) => !exported.has(name))).toEqual([]);
});

test('the page shows every group, and no title twice', async () => {
  const page = await Bun.file(join(catalog, 'docs/Components.mdx')).text();
  const shown = [...page.matchAll(/componentTable\('(?<group>[^']+)'\)/gu)].map(
    (m) => m.groups?.['group'],
  );
  expect(shown).toEqual(Object.keys(GROUPS));
  expect(new Set(all.map((part) => part.title)).size).toBe(all.length);
});

async function publicNames(): Promise<string[]> {
  const index = await withParts('index.ts');
  return [...index.matchAll(/export \{(?<list>[^}]*)\}/gu)].flatMap((m) =>
    (m.groups?.['list'] ?? '')
      .split(',')
      .map((name) => name.trim())
      .filter((name) => /^[A-Z]\w*$/u.test(name)),
  );
}

test('each public component is in a story', async () => {
  const names = await publicNames();
  expect(names.length).toBeGreaterThan(60);
  const files = await Array.fromAsync(new Bun.Glob('stories/*.tsx').scan(catalog));
  const texts = await Promise.all(files.map((file) => Bun.file(join(catalog, file)).text()));
  const drawn = new Set(texts.flatMap((text) => text.match(/(?<=<|component: )[A-Z]\w*/gu) ?? []));
  expect(names.filter((name) => !drawn.has(name))).toEqual([]);
});

/** What AI agents read (`soroe tools docs show`) comes from the metas, not from what stories draw. */
test('each public component is the component or a subcomponent of a story file, with its docgen', async () => {
  const config = await loadConfig(catalog);
  const { index } = await buildIndex(config);
  const { components } = await collectManifest(config, index);
  const parts = components.flatMap((c) => Object.values(c.subcomponents ?? {}));
  expect(parts.filter((p) => p.error !== undefined)).toEqual([]);
  const documented = new Set([...components, ...parts].map((c) => c.name));
  const names = await publicNames();
  expect(names.filter((name) => !documented.has(name))).toEqual([]);
});
