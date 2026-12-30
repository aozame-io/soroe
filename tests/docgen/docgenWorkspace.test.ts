/** Docgen of components from another package of the workspace, and from behind an alias. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { documentedComponent, writeDocgenModules } from '../../src/compile/docgen/sidecar';
import type { DocgenRow } from '../../src/shared/docgen/registry';

let root: string;
const FILES = {
  'ui/package.json': '{ "name": "@acme/ui", "exports": { "./react": "./src/index.ts" } }',
  'ui/src/index.ts': "export { Card } from './Card';\nexport { helper } from './helper';\n",
  'ui/src/Card.tsx': 'export const Card = (p: { /** Shown on top */ title: string }) => p.title;\n',
  'ui/src/helper.ts': 'export const helper = (p: { of: string }) => p.of;\n',
  'app/tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
  'app/src/Tag.tsx': 'export const Tag = (p: { /** In it */ text: string }) => p.text;\n',
  'app/Card.stories.ts':
    "import { Card, helper } from '@acme/ui/react';\nexport default { component: Card, args: { title: helper({ of: 'a' }) } };\nexport const A = {};\n",
  'app/Tag.stories.ts':
    "import { Tag } from '@/Tag';\nexport default { component: Tag };\nexport const A = {};\n",
  'app/Helped.stories.ts':
    "import { helper } from '@acme/ui/react';\nexport default { title: helper({ of: 'Helped' }) };\nexport const A = {};\n",
};

beforeAll(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-workspace-')));
  await Promise.all(Object.entries(FILES).map(([file, text]) => Bun.write(join(root, file), text)));
  // As a package manager links the packages of a workspace
  await mkdir(join(root, 'app/node_modules/@acme'), { recursive: true });
  await symlink(join(root, 'ui'), join(root, 'app/node_modules/@acme/ui'));
});
afterAll(() => rm(root, { recursive: true, force: true }));

test.each([
  ['Card', 'title', 'Shown on top', 'ui/src/Card.tsx'],
  ['Tag', 'text', 'In it', 'app/src/Tag.tsx'],
])('%s has its props, and the manifest its file', async (name, prop, description, file) => {
  const app = join(root, 'app');
  const story = join(app, `${name}.stories.ts`);
  // (dev: what a server asks for later has no props here)
  const out = await writeDocgenModules(app, join(root, 'cache'), [story], false);
  const { default: rows } = (await import(out.get(story) ?? '')) as { default: DocgenRow[] };
  expect(rows).toContainEqual([
    null,
    name,
    expect.objectContaining({
      props: { [prop]: expect.objectContaining({ description }) as unknown },
    }),
    true,
  ]);
  const found = await documentedComponent(app, story);
  expect(found?.file).toBe(join(root, file));
});

test('a package that gives a story no component is not read', async () => {
  const app = join(root, 'app');
  const story = join(app, 'Helped.stories.ts');
  expect(await writeDocgenModules(app, join(root, 'cache'), [story], false)).toEqual(new Map());
});
