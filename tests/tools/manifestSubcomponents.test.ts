/** A story file about several components: what the manifests and the docs tools say of the others. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { buildManifests } from '../../src/server/manifest/files';
import { runTools } from '../../src/server/tools/cli';
import { loadCatalog } from '../../src/shared/published/load';
import { COMPONENTS_MANIFEST, MANIFEST_DEBUGGER } from '../../src/shared/published/paths';
import { pick } from '../support/helpers';

const FILES = {
  'jsx/soroe.config.ts': "export default { stories: ['*.stories.tsx'], renderer: 'react' };",
  'jsx/Menu.tsx': `
/** Opens a list of actions. */
export function Menu(props: { /** What the button says. */ label: string }) {
  return <button>{props.label}</button>;
}
/**
 * One action of the list.
 * @summary A row of a Menu
 * @deprecated Use Row.
 */
export function MenuItem(props: { /** Runs when it is chosen. */ onClick?: () => void }) {
  return <li {...props} />;
}
export function Plain() {
  return <hr />;
}
`,
  'jsx/Menu.stories.tsx': `
import { Menu, MenuItem as Item, Plain } from './Menu';
import { Lost } from './Lost';
export default { title: 'Menu', component: Menu, subcomponents: { MenuItem: Item, Plain, Lost } };
export const Open = { args: { label: 'File' } };
`,
  // no component: the file is about its parts
  'jsx/Parts.stories.tsx': `
import { MenuItem } from './Menu';
export default { title: 'Pieces', subcomponents: { MenuItem } };
export const One = { render: () => <MenuItem /> };
`,
  'vue/soroe.config.ts': "export default { stories: ['*.stories.ts'], renderer: 'vue' };",
  'vue/Tabs.vue':
    '<script setup lang="ts">\ndefineProps<{ label: string }>();\n</script>\n<template><b /></template>\n',
  'vue/Tab.vue':
    '<script setup lang="ts">\ndefineProps<{\n  /** The panel it opens. */\n  panel: string;\n}>();\n</script>\n<template><i /></template>\n',
  'vue/Tabs.stories.ts':
    "import Tab from './Tab.vue';\nimport Tabs from './Tabs.vue';\nexport default { title: 'Tabs', component: Tabs, subcomponents: { Tab } };\nexport const Two = {};\n",
  'lit/soroe.config.ts': "export default { stories: ['*.stories.ts'], renderer: 'lit' };",
  'lit/x-card.ts':
    "import { LitElement } from 'lit';\nimport { customElement, property } from 'lit/decorators.js';\n/** A card. */\n@customElement('x-card')\nexport class XCard extends LitElement {\n  /** Its title. */\n  @property() heading = '';\n}\n/** A line of the card. */\n@customElement('x-line')\nexport class XLine extends LitElement {\n  /** Its text. */\n  @property() text = '';\n}\n",
  'lit/Card.stories.ts':
    "import './x-card';\nexport default { title: 'Card', component: 'x-card', subcomponents: { Line: 'x-line' } };\nexport const One = {};\n",
};

let root = '';
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-subcomponents-'));
  await Promise.all(Object.entries(FILES).map(([f, text]) => Bun.write(join(root, f), text)));
});
afterAll(() => rm(root, { recursive: true, force: true }));

async function manifests(dir: string): Promise<Map<string, string>> {
  const config = await loadConfig(join(root, dir));
  const { index } = await buildIndex(config);
  return buildManifests(config, index);
}

let calls = 0;
async function tools(dir: string, ...args: string[]): Promise<string> {
  calls += 1;
  const output = join(root, `out-${String(calls)}.txt`);
  await runTools([...args, '--cwd', join(root, dir), '-o', output]);
  const out = await Bun.file(output).text();
  return out.trimEnd();
}

describe('subcomponents', () => {
  test("the docgen file has each one's docgen under the name the meta gives it, as Storybook's", async () => {
    const files = await manifests('jsx');
    const docgen: unknown = JSON.parse(files.get('services/core/docgen/menu.json') ?? '');
    const subs = pick(docgen, 'components', 'menu', 'subcomponents');
    expect(Object.keys(subs ?? {})).toEqual(['MenuItem', 'Plain', 'Lost']);
    expect(pick(subs, 'MenuItem')).toMatchObject({
      name: 'MenuItem',
      summary: 'A row of a Menu',
      description: 'One action of the list.',
      import: "import { MenuItem as Item } from './Menu';",
      reactDocgenTypescript: { props: { onClick: { description: 'Runs when it is chosen.' } } },
    });
    expect(pick(subs, 'Lost', 'error')).toEqual({
      name: 'No component import found',
      message: 'No component file found for the "Lost" subcomponent.',
    });
    expect(files.get(MANIFEST_DEBUGGER)).toContain('<h4>MenuItem</h4>');
    // the entry only names them: `docs list` reads no more than this file
    const list: unknown = JSON.parse(files.get(COMPONENTS_MANIFEST) ?? '');
    expect(pick(list, 'components', 'menu', 'subcomponentNames')).toEqual([
      'MenuItem',
      'Plain',
      'Lost',
    ]);
  });

  test('docs show prints them after the props, in the layout of Storybook 11', async () => {
    const out = await tools('jsx', 'docs', 'show', '--id', 'menu');
    expect(out).toContain(
      [
        '## Subcomponents',
        '',
        '### MenuItem',
        '',
        '> **Deprecated:** Use Row.',
        '',
        'A row of a Menu',
        '',
        'One action of the list.',
        '',
        '```',
        "import { MenuItem as Item } from './Menu';",
        '```',
        '',
        '#### Props',
        '',
        '```',
        'export interface MenuItemProps {',
        '  /** Runs when it is chosen. */',
        '  onClick?: () => void;',
        '}',
        '```',
        '',
      ].join('\n'),
    );
    expect(out.indexOf('## Props')).toBeLessThan(out.indexOf('## Subcomponents'));
    expect(out.indexOf('## Subcomponents')).toBeLessThan(out.indexOf('## Stories'));
    expect(out).toContain('### Lost');
    expect(out).toContain('Error: No component import found');
  });

  test('a file about no single component shows its parts', async () => {
    const out = await tools('jsx', 'docs', 'show', '--id', 'pieces');
    expect(out).toContain('### MenuItem');
    expect(out).toContain('export interface MenuItemProps {');
  });

  test('docs list names them, and an id that is one of them leads to its component', async () => {
    const list = await tools('jsx', 'docs', 'list');
    expect(list).toContain(
      '- Menu (menu): Opens a list of actions.\n  - with MenuItem, Plain, Lost\n',
    );
    const missing = await tools('jsx', 'docs', 'show', '--id', 'plain');
    expect(missing).toContain('- Menu (with Plain): bunx soroe tools docs show --id menu');
  });

  test('Vue: the API text of each, its headings below its name', async () => {
    const out = await tools('vue', 'docs', 'show', '--id', 'tabs');
    expect(out).toContain('### Tab\n\n#### Props\n\n```\nexport type TabProps = {');
    expect(out).toContain('The panel it opens.');
  });

  test('custom elements: found by their tag', async () => {
    const out = await tools('lit', 'docs', 'show', '--id', 'card');
    expect(out).toContain('### Line\n\nA line of the card.');
    expect(out).toContain('Its text.');
  });

  test('a catalog Storybook built names no parts in its list; they are read from the docgen', async () => {
    const files = new Map([
      [
        COMPONENTS_MANIFEST,
        JSON.stringify({
          v: 1,
          components: { a: { id: 'a', name: 'A', docgen: { $ref: '../x.json#/a' } } },
        }),
      ],
      ['x.json', JSON.stringify({ a: { subcomponents: { B: { description: 'Part of A.' } } } })],
    ]);
    const { components } = await loadCatalog((path) => Promise.resolve(files.get(path)));
    expect(components[0]?.subcomponentNames).toEqual(['B']);
    expect(components[0]?.subcomponents?.['B']).toMatchObject({
      name: 'B',
      description: 'Part of A.',
    });
  });
});
