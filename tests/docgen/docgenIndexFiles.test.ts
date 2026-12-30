/** Docgen of components a story imports through index files (`import { Card } from './lib'`). */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { documentedComponent, writeDocgenModules } from '../../src/compile/docgen/sidecar';
import type { DocgenRow } from '../../src/shared/docgen/registry';

let root: string;
let story: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-index-'));
  story = join(root, 'Card.stories.ts');
  const files = {
    'lib/index.ts':
      "export { Inner as Card, type Props } from './deep';\nexport * from './Tag';\nexport { nope } from './gone';\n",
    'lib/deep/index.ts': "export { default as Inner } from './Card';\n",
    'lib/deep/Card.tsx':
      'export default function Card(p: { /** Shown on top */ title: string }) { return p.title; }\n',
    'lib/Tag.tsx': 'export const Tag = (p: { text: string }) => p.text;\n',
    'lib/gone.ts': 'export const nope = 1;\n',
    'Card.stories.ts':
      "import { Card, nope, Tag as Label } from './lib';\nexport default { component: Card, args: { nope } };\nexport const A = { render: () => Label({ text: 'a' }) };\n",
  };
  await Promise.all(Object.entries(files).map(([file, text]) => Bun.write(join(root, file), text)));
});
afterAll(() => rm(root, { recursive: true, force: true }));

test('they have their docgen, under the name the index exports', async () => {
  const out = await writeDocgenModules(root, join(root, 'cache'), [story], true);
  const { default: rows } = (await import(out.get(story) ?? '')) as { default: DocgenRow[] };
  expect(rows.map(([, name, , main]) => [name, main])).toEqual([
    ['Card', true],
    ['Tag', undefined],
  ]);
  const [namespace, , info] = rows[0] ?? [];
  expect(info).toMatchObject({
    displayName: 'Card',
    props: { title: { description: 'Shown on top' } },
  });
  expect(typeof Reflect.get(namespace as object, 'Card')).toBe('function');
});

test('the manifest names the file of the component, not the index', async () => {
  const found = await documentedComponent(root, story);
  expect(found?.file).toBe(join(root, 'lib/deep/Card.tsx'));
});
