/** What the code of a story file can name, told to the browser (src/compile/indexer/storyScope.ts). */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { scopeOf, scopeRegistration } from '../../src/compile/indexer/storyScope';
import { STORY_SCOPES } from '../../src/story/run/hookNames';
import { scopeValues } from '../../src/ui/preview/edited/scope';

const dir = await mkdtemp(join(tmpdir(), 'soroe-story-scope-'));
afterAll(() => rm(dir, { recursive: true, force: true }));

const CODE = `import type { Meta } from '@soroe/soroe';
import { Button, type ButtonProps, Card as Panel, Unused } from './parts';
import * as Tabs from './tabs';
import icons from './icons';
type Story = ButtonProps;
/** Tabs.NotReally, and import { Nothing } from './nothing' */
const label = "const fake = 'Tabs.Neither'; Unused ButtonProps";
async function load() {}
export default { component: Button } satisfies Meta;
export const One: Story = { render: () => <Tabs.Root x={Tabs.size}><Panel>{icons}</Panel></Tabs.Root> };
`;

describe('scopeOf', () => {
  test('tells the names that the code uses, and of a namespace only the members it uses', () => {
    expect(Object.fromEntries(scopeOf('/p/a.stories.tsx', CODE))).toEqual({
      Button: 'Button',
      Panel: 'Panel',
      icons: 'icons',
      label: 'label',
      load: 'load',
      One: 'One',
      Tabs: '({ Root: Tabs.Root, size: Tabs.size })',
    });
  });

  test('files that are no scripts, and broken ones, have no names', () => {
    expect(scopeOf('/p/a.stories.svelte', CODE).size).toBe(0);
    expect(scopeOf('/p/a.stories.tsx', 'const = <').size).toBe(0);
    expect(scopeRegistration('/p/a.stories.svelte', CODE, '"a"')).toBe('');
  });
});

test('the line builds without the types and the unused parts, and the browser reads the values', async () => {
  const file = join(dir, 'a.stories.tsx');
  const code = `import { Button, type Props, Heavy } from './parts';
import * as Tabs from './tabs';
export const One = { title: 'Heavy Props', component: Button, tab: Tabs.Root, typed: 1 as unknown as Props };
`;
  await Promise.all([
    Bun.write(
      join(dir, 'parts.ts'),
      "export type Props = 1; export const Button = 'the button'; export const Heavy = 'HEAVY';",
    ),
    Bun.write(join(dir, 'tabs.ts'), "export const Root = 'root'; export const Other = 'OTHER';"),
    Bun.write(file, code + scopeRegistration(file, code, '"./a.stories.tsx"')),
  ]);
  const built = await Bun.build({ entrypoints: [file], minify: true });
  const js = (await built.outputs[0]?.text()) ?? '';
  expect(js).not.toContain('HEAVY');
  expect(js).not.toContain('OTHER');
  const out = join(dir, 'out.js');
  await Bun.write(out, js);
  await import(out);
  const values = scopeValues('./a.stories.tsx');
  expect(values.get('Button')).toBe('the button');
  expect(values.get('Tabs')).toEqual({ Root: 'root' });
  expect(scopeValues('./other.stories.tsx').size).toBe(0);
  Reflect.deleteProperty(globalThis, Symbol.for(STORY_SCOPES));
  expect(scopeValues('./a.stories.tsx').size).toBe(0);
});
