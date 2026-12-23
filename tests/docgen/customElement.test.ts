/**
 * Custom elements for docgen: where a tag's declaration is found (the project's manifest, the
 * story's imports, the preview's), and what the preview and the manifests get. Reading a class is in
 * customElementClass.test.ts, parity with Storybook's own output in docgenParity.test.ts.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { loadConfig } from '../../src/config/config';
import { argTypesFromDocgen, docgenDescription } from '../../src/docgen/argTypes';
import { manifestDeclaration } from '../../src/docgen/cem';
import { cemApiDescription } from '../../src/docgen/cemApi';
import { cemArgTypes } from '../../src/docgen/cemArgTypes';
import { elementFinder, storyTags } from '../../src/docgen/elements';
import { docgenOf, registerDocgen, type DocgenRow } from '../../src/docgen/registry';
import {
  getCustomElementsManifest,
  setCustomElementsManifest,
} from '../../src/docgen/runtimeManifest';
import { docgenImporter } from '../../src/docgen/sidecar';
import { buildIndex } from '../../src/indexer/indexer';
import { buildManifests } from '../../src/manifest/files';
import { pick } from '../helpers';

let root = '';
const FILES: Record<string, string> = {
  'package.json': '{ "name": "x", "dependencies": { "lit": "*", "svelte": "*" } }',
  'tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
  'src/index.ts': "export * from './card';\nexport * from './loop';\n",
  'src/loop.ts': "import './index';\nexport const loop = 1;\n",
  'src/tone.ts': "export type Tone = 'info' | 'warn';\nexport type Tones = Tone[];\n",
  'src/card.ts': `
import { LitElement, html } from 'lit';
import type { Tone } from '@/tone';
const tag = 'x-card';
/** A card. */
export class XCard extends LitElement {
  /** How it looks. */
  @property() accessor tone: Tone = 'info';
  @property({ type: Boolean }) wide = false;
  render() { return html\`<p>}</p>\`; }
}
customElements.define(tag, XCard);
`,
  'src/card.stories.ts': `
import './index';
/** Cards. */
export default { title: 'Card', component: 'x-card', subcomponents: { Item: 'x-item', Gone: 'x-gone' } };
export const Primary = { args: { tone: 'warn' } };
`,
  'src/item.ts': '/** @element x-item */\nexport class XItem extends HTMLElement { value = 1; }\n',
  'src/Tag.svelte':
    '<!-- @component\nA tag. @summary Small label\n-->\n<script lang="ts">let { label }: { label: string } = $props();</script>\n',
  'src/Tag.stories.ts':
    "import Tag from '@/Tag.svelte';\nexport default { title: 'Tag', component: Tag, args: { label: 'New' } };\nexport const Primary = {};\n",
  '.soroe/preview.ts': "import '../src/item';\nexport default {};\n",
};

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-elements-'));
  await Promise.all(
    Object.entries(FILES).map(async ([path, text]) => {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await Bun.write(join(root, path), text);
    }),
  );
});
afterAll(() => rm(root, { recursive: true, force: true }));

const story = (): string => join(root, 'src/card.stories.ts');

describe('finding an element', () => {
  test('through the imports of the story file, then the preview file', async () => {
    const find = await elementFinder(root, join(root, '.soroe/preview.ts'));
    expect(find('x-card', story())?.description).toBe('A card.');
    expect(find('x-item', story())?.members.map((m) => m.name)).toEqual(['value']);
    // imports that go round in circles end
    expect(find('x-gone', story())).toBeUndefined();
    const alone = await elementFinder(root);
    expect(alone('x-item', story())).toBeUndefined();
    expect(alone('x-card', join(root, 'missing.ts'))).toBeUndefined();
  });

  test("the project's own manifest comes first, with what its classes inherit", async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-cem-'));
    const manifest = {
      modules: [
        {
          path: './src/base.js',
          declarations: [
            {
              name: 'Base',
              members: [
                { kind: 'field', name: 'name', type: { text: 'string' }, description: 'Its name.' },
              ],
              attributes: [{ name: 'name', fieldName: 'name' }],
            },
          ],
        },
        {
          path: 'src/x.js',
          declarations: [
            {
              name: 'XOne',
              tagName: 'x-one',
              description: 'From the manifest.',
              superclass: { name: 'Base', module: '/src/base.js' },
              mixins: [{ name: 'Far', package: 'elsewhere' }, { name: 'XOne' }],
              members: [
                { kind: 'field', name: 'name', default: "'a'" },
                { kind: 'field', name: 'ro', readonly: true, type: { text: 'number' } },
                { kind: 'method' },
              ],
              slots: [{ name: '' }],
              deprecated: 'Use x-two',
            },
            { name: 'XTwo', deprecated: true },
          ],
          exports: [
            { kind: 'custom-element-definition', name: 'x-two', declaration: { name: 'XTwo' } },
            { kind: 'custom-element-definition', name: 'x-lost' },
          ],
        },
      ],
    };
    await Bun.write(join(dir, 'package.json'), '{ "customElements": "custom-elements.json" }');
    await Bun.write(join(dir, 'custom-elements.json'), JSON.stringify(manifest));
    const find = await elementFinder(dir);
    const one = find('x-one', join(dir, 'x.stories.ts'));
    if (one === undefined) throw new Error('no x-one');
    expect(one.description).toBe('From the manifest.');
    const rows = cemArgTypes(one);
    expect(rows['name']).toMatchObject({
      description: 'Its name.',
      type: { name: 'string' },
      table: { category: 'attributes', defaultValue: { summary: "'a'" } },
    });
    expect(rows['ro']?.control).toBe(false);
    expect(rows['default-slot']?.name).toBe('default');
    expect(cemApiDescription(one)).toContain('readonly ro: number;');
    expect(manifestDeclaration(manifest, 'x-two')).toMatchObject({
      name: 'XTwo',
      deprecated: true,
    });
    expect(manifestDeclaration(manifest, 'x-lost')).toBeUndefined();
    expect(manifestDeclaration('no manifest', 'x-one')).toBeUndefined();
    // Storybook's `framework.options.customElementsManifest` names a manifest elsewhere
    await Bun.write(join(dir, 'package.json'), '{}');
    expect((await elementFinder(dir))('x-one', join(dir, 'x.stories.ts'))).toBeUndefined();
    const named = await elementFinder(dir, undefined, './custom-elements.json');
    expect(named('x-one', join(dir, 'x.stories.ts'))?.description).toBe('From the manifest.');
    const config = await loadConfig(dir, {
      framework: {
        name: '@storybook/web-components-vite',
        options: { customElementsManifest: './custom-elements.json' },
      },
    });
    expect([config.renderer, config.customElementsManifest]).toEqual([
      'lit',
      './custom-elements.json',
    ]);
    await rm(dir, { recursive: true, force: true });
  });

  test('setCustomElementsManifest: a manifest from the preview file comes before the build', () => {
    registerDocgen({}, [
      [null, 'x-run', { displayName: 'x-run', description: 'Built.', argTypes: {} }],
    ]);
    expect(docgenDescription('x-run')).toBe('Built.');
    expect(getCustomElementsManifest()).toBeUndefined();
    setCustomElementsManifest({
      modules: [
        {
          path: 'x.js',
          declarations: [
            {
              name: 'XRun',
              tagName: 'x-run',
              summary: 'At runtime.',
              attributes: [{ name: 'tone', type: { text: 'string' } }],
            },
          ],
        },
      ],
    });
    try {
      expect(docgenDescription('x-run')).toBe('At runtime.');
      expect(argTypesFromDocgen('x-run')?.['tone']?.table?.category).toBe('attributes');
      // A tag the manifest lacks still has what the build found
      registerDocgen({}, [
        [null, 'x-kept', { displayName: 'x-kept', description: 'Other.', argTypes: {} }],
      ]);
      expect(docgenDescription('x-kept')).toBe('Other.');
    } finally {
      setCustomElementsManifest(undefined);
    }
  });

  test('the tags of a story file: literals, constants, subcomponents', () => {
    expect(storyTags(FILES['src/card.stories.ts'] ?? '')).toEqual({
      component: 'x-card',
      tags: ['x-card', 'x-item', 'x-gone'],
      subs: [
        { name: 'Item', local: 'x-item' },
        { name: 'Gone', local: 'x-gone' },
      ],
    });
    expect(
      storyTags("const tag = 'x-a';\nexport default { component: tag as string };").component,
    ).toBe('x-a');
    expect(storyTags('export default { component: Button };').tags).toEqual([]);
    expect(storyTags('export default {};').tags).toEqual([]);
  });
});

describe('where it goes', () => {
  test('the preview knows a tag by its name', () => {
    const info = { displayName: 'x-reg', description: 'Hi.', argTypes: { a: { name: 'a' } } };
    const rows: DocgenRow[] = [[null, 'x-reg', info]];
    registerDocgen({ default: { component: 'x-reg' } }, rows);
    expect(argTypesFromDocgen('x-reg')).toEqual({ a: { name: 'a' } });
    expect(docgenDescription('x-reg')).toBe('Hi.');
    expect(docgenOf('x-other')).toBeUndefined();
    expect(docgenOf('button')).toBeUndefined();
  });

  test('a story file loads the docgen of its tags; nothing imports the elements for it', async () => {
    const config = await loadConfig(root, { renderer: 'lit' });
    const importer = await docgenImporter(config, [story()], true);
    const code = importer(story(), story());
    expect(code).toContain('registerDocgen');
    const file = /import\("(?<f>[^"]+)"\)/u.exec(code)?.groups?.['f'] ?? '';
    const text = await Bun.file(file).text();
    expect(text).toContain('[null, "x-card", {"displayName":"x-card","description":"A card."');
    expect(text).toContain('"x-item"');
    expect(text).not.toContain('import * as');
  });

  test.each([
    ['lit', 'card', 'x-card', 'web-components', "tone?: 'info' | 'warn' = 'info';", 'tone="warn"'],
    ['svelte', 'tag', 'Tag', 'svelte', 'label: string;', '<Tag label="New" />'],
  ] as const)('%s: the manifests', async (renderer, id, name, kind, api, snippet) => {
    const config = await loadConfig(root, {
      renderer,
      stories: [renderer === 'lit' ? 'src/card.stories.ts' : 'src/Tag.stories.ts'],
    });
    const { index } = await buildIndex(config);
    const files = await buildManifests(config, index);
    const parse = (path: string): unknown => JSON.parse(files.get(path) ?? 'null');
    const docgen = pick(parse(`services/core/docgen/${id}.json`), 'components', id);
    expect(pick(docgen, 'name')).toBe(name);
    expect(pick(docgen, 'renderer')).toBe(kind);
    expect(pick(docgen, 'apiDescription')).toContain(api);
    const stories = pick(parse(`services/core/story-docs/${id}.json`), 'components', id);
    expect(pick(stories, 'stories', `${id}--primary`, 'snippet')).toContain(snippet);
  });
});
