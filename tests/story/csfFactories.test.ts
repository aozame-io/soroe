/**
 * CSF Factories (Storybook's CSF 4): `definePreview` → `preview.meta` → `meta.story`, `.extend`,
 * `.test`, and how the rest of soroe reads them (annotations, index, sidebar, story tests).
 */
import { describe, expect, test } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { csfIndexer } from '../../src/compile/indexer/csfIndexer';
import { analyzeCsf } from '../../src/compile/indexer/indexer';
import {
  csfMeta,
  isTagged,
  previewLayers,
  storyExportFor,
  storyTests,
  unwrapFactory,
} from '../../src/shared/csf/factoryTags';
import type { IndexEntry, StoryIndex } from '../../src/shared/types';
// oxlint-disable-next-line import/no-namespace -- レンダラーはモジュールの名前空間のまま渡す（生成コードと同じ形）
import * as vanilla from '../../src/story/renderers/vanilla';
import { prepareStory, storiesOf } from '../../src/story/run/compose';
import { definePreview, extendInput } from '../../src/story/run/csfFactories';
import { composeStories, setProjectAnnotations } from '../../src/story/run/portable';
import { composeProjectAnnotations } from '../../src/story/run/projectAnnotations';
import { registerStoryTests, toPreview, type TestApi } from '../../src/story/run/storyTest';
import type { SidebarProps } from '../../src/ui/manager/sidebar/sidebar';
import { buildTree } from '../../src/ui/manager/sidebar/sidebarTree';
import { setupDom } from '../support/dom';
import { drawnSidebar } from '../support/drawnSidebar';
import { link } from '../support/sidebar';

setupDom();

const button = (props: { label: string; primary?: boolean }) =>
  `<button class="${props.primary === true ? 'primary' : ''}">${props.label}</button>`;

const addon = { parameters: { fromAddon: true }, initialGlobals: { theme: 'dark' } };
const preview = definePreview({
  addons: [addon],
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});
const meta = preview.meta({
  title: 'Factory/Button',
  component: button,
  args: { label: 'Hi' },
  render: (args) => button(args),
});
const Primary = meta.story({ args: { primary: true }, tags: ['a'], parameters: { x: [1, 2] } });
const Wide = Primary.extend({ args: { label: 'Wide' }, tags: ['b'], parameters: { x: [3] } });
const Plain = meta.story();
const FromFn = meta.story(() => '<i>fn</i>');
const checks: string[] = [];
const Tested = Primary.test('renders the label', ({ canvasElement }) => {
  checks.push(canvasElement.textContent);
});
const WithOverrides = Primary.test('as ghost', { args: { label: 'Ghost' } }, () => {
  checks.push('ghost');
});
const mod = { Primary, Wide, Plain, FromFn };

describe('factory objects', () => {
  test('tags, input and unwrapping', () => {
    expect(isTagged(preview, 'Preview')).toBe(true);
    expect(isTagged(meta)).toBe(true);
    expect(isTagged(Primary, 'Meta')).toBe(false);
    expect(isTagged({ _tag: 'Other', input: {} })).toBe(false);
    expect(unwrapFactory(Primary)).toBe(Primary.input);
    expect(unwrapFactory(5)).toBe(5);
    expect(Primary.meta).toBe(meta);
    expect(meta.preview).toBe(preview);
    expect(previewLayers(preview)).toEqual([addon, preview]);
    expect(previewLayers({ a: 1 })).toEqual([{ a: 1 }]);
    expect(preview.type<{ args: { extra: string } }>().meta({ title: 'T' }).input.title).toBe('T');
    expect(meta.type<{ args: { more: number } }>().input).toBe(meta.input);
  });

  test('a preview composes its addons first; composed is cached', () => {
    expect(preview.composed.parameters).toEqual({ fromAddon: true, layout: 'centered' });
    expect(preview.composed.initialGlobals).toEqual({ theme: 'dark' });
    expect(preview.composed).toBe(preview.composed);
    expect(composeProjectAnnotations([preview]).parameters).toEqual(preview.composed.parameters);
    expect(toPreview({ default: preview })).toMatchObject({ tags: ['autodocs'] });
  });

  test('extend merges like Storybook (args shallow, parameters deep with arrays replaced, lists concatenated)', () => {
    expect(Wide.input).toMatchObject({
      args: { primary: true, label: 'Wide' },
      tags: ['a', 'b'],
      parameters: { x: [3] },
    });
    expect(
      extendInput({ decorators: [() => 1] }, { decorators: [() => 2] }).decorators,
    ).toHaveLength(2);
    const { composed } = Wide;
    expect(composed).toMatchObject({
      id: 'factory-button--story',
      args: { label: 'Wide', primary: true },
      parameters: { layout: 'centered', fromAddon: true, x: [3] },
    });
    expect(['autodocs', 'a', 'b'].every((t) => composed.tags.includes(t))).toBe(true);
    expect(Wide.composed).toEqual(composed);
  });

  test('story(fn) is a render function; play falls back to the meta and to a no-op', async () => {
    expect(FromFn.input.render?.({ label: 'x' }, {} as never)).toBe('<i>fn</i>');
    expect(Plain.input).toEqual({});
    expect(await Plain.play({} as never)).toBeUndefined();
    const withPlay = preview.meta({ title: 'P', play: () => 'meta play' });
    expect(withPlay.story().play({} as never)).toBe('meta play');
  });

  test('test() makes a child story that runs after the story play', () => {
    expect(storyTests(Primary)).toEqual([Tested, WithOverrides]);
    expect(storyTests(Wide)).toEqual([]);
    expect(storyTests({})).toEqual([]);
    expect(Tested.input).toMatchObject({
      name: 'renders the label',
      tags: ['a', 'test-fn', '!autodocs'],
    });
    expect(WithOverrides.input.args).toEqual({ primary: true, label: 'Ghost' });
  });

  test('a test of a story whose play uses mount keeps mount destructured', async () => {
    const order: string[] = [];
    const Mounting = meta.story({
      play: async ({ mount }) => {
        order.push('story');
        await mount();
      },
    });
    const child = Mounting.test('after mount', async ({ mount }) => {
      order.push(typeof mount);
    });
    const prepared = prepareStory('Mounting', child, meta, preview);
    expect(prepared.usesMount).toBe(true);
    await prepared.play?.({ mount: async () => undefined } as never);
    expect(order).toEqual(['story', 'function']);
  });
});

describe('reading CSF modules made of factories', () => {
  test('the meta comes from the stories when there is no default export', () => {
    expect(csfMeta(mod)).toBe(meta);
    expect(csfMeta({ default: { title: 'X' } })).toEqual({ title: 'X' });
    expect(csfMeta({ Plain: {} })).toBeUndefined();
    expect(storiesOf(mod)).toEqual(['Primary', 'Wide', 'Plain', 'FromFn']);
    const prepared = prepareStory('Primary', Primary, csfMeta(mod), preview);
    expect(prepared).toMatchObject({
      title: 'Factory/Button',
      initialArgs: { label: 'Hi', primary: true },
    });
  });

  test('index entries of tests resolve to the test story', () => {
    const entry = { exportName: 'Primary', name: 'as ghost', subtype: 'test' as const };
    expect(storyExportFor(mod, entry)).toBe(WithOverrides);
    expect(storyExportFor(mod, { ...entry, subtype: 'story' })).toBe(Primary);
    expect(storyExportFor(mod, { ...entry, name: 'missing' })).toBeUndefined();
  });

  test('portable stories accept a factory preview', () => {
    setProjectAnnotations(preview);
    const { Primary: composed } = composeStories(mod);
    expect(composed.parameters).toMatchObject({ layout: 'centered', fromAddon: true });
    setProjectAnnotations({});
  });

  test('story tests register .test() under the story name', async () => {
    const names: string[] = [];
    const runs: (() => Promise<void>)[] = [];
    const api: TestApi = {
      describe: (_name, body) => {
        body();
      },
      test: Object.assign(
        (name: string, run: () => Promise<void>) => {
          names.push(name);
          runs.push(run);
        },
        { skip: () => undefined },
      ),
    };
    registerStoryTests(mod, { ...api, renderer: vanilla, preview, a11y: false });
    expect(names).toEqual([
      'Primary',
      'Primary › renders the label',
      'Primary › as ghost',
      'Wide',
      'Plain',
      'From Fn',
    ]);
    await runs[1]?.();
    await runs[2]?.();
    expect(checks).toEqual(['Hi', 'ghost']);
  });
});

describe('indexer', () => {
  const code = `import preview from '../preview';
const meta = preview.type<{ args: { x: 1 } }>().meta({ title: 'F/Button', tags: ['m'] });
export const Primary = meta.story({ name: 'Main', tags: ['p'] });
export const Wide = Primary.extend({ tags: ['w'], play: async () => {} });
export const Wider = Wide.extend({});
export const Empty = meta.story();
Primary.test('renders', async () => {});
Wide.test("works, too", {}, async () => {});
`;
  const info = analyzeCsf(code, 'B.stories.ts', 'src/B.stories.ts');

  test('meta without a default export, story names, extended tags and play, tests', () => {
    expect(info.title).toBe('F/Button');
    expect(info.tags).toEqual(['m']);
    const byName = Object.fromEntries(info.stories.map((s) => [s.exportName, s]));
    expect(byName['Primary']).toMatchObject({ name: 'Main', tags: ['p'], tests: ['renders'] });
    expect(byName['Wide']).toMatchObject({ tags: ['p', 'w', 'play-fn'], tests: ['works, too'] });
    expect(byName['Wider']?.tags).toEqual(['p', 'w', 'play-fn']);
    expect(byName['Empty']).toMatchObject({ tags: [], tests: [] });
    expect(
      analyzeCsf('export default preview.meta({ title: "D" });', 'D.stories.ts', 'src/D.stories.ts')
        .title,
    ).toBe('D');
  });

  test('a test is an entry of its own, under its story and out of the docs page', async () => {
    const file = join(tmpdir(), `soroe-${crypto.randomUUID()}.stories.ts`);
    await Bun.write(file, code);
    const [story, own] = await csfIndexer.createIndex(file, { makeTitle: String });
    await Bun.file(file).delete();
    expect(story).toMatchObject({ __id: 'f-button--primary', tags: ['m', 'p'] });
    expect(own).toMatchObject({
      __id: 'f-button--primary:renders',
      subtype: 'test',
      parent: 'f-button--primary',
      tags: ['m', 'p', '!autodocs', 'test-fn'],
    });
  });
});

describe('sidebar', () => {
  const entry = (id: string, more: Partial<IndexEntry> = {}): IndexEntry => ({
    id,
    title: 'F/Button',
    name: id,
    exportName: 'Primary',
    importPath: './B.stories.ts',
    type: 'story',
    tags: [],
    ...more,
  });
  const index: StoryIndex = {
    v: 5,
    entries: {
      'f-button--primary:renders': entry('f-button--primary:renders', {
        subtype: 'test',
        parent: 'f-button--primary',
        name: 'renders',
      }),
      'f-button--primary': entry('f-button--primary', { name: 'Primary' }),
      'f-button--orphan:x': entry('f-button--orphan:x', { subtype: 'test', parent: 'gone' }),
    },
  };
  const tree = buildTree(index);
  const props = (over: Partial<SidebarProps> = {}): SidebarProps => ({
    tree,
    selectedId: undefined,
    expanded: new Set(['F', 'F/Button']),
    matches: null,
    onSelect: () => undefined,
    onToggle: () => undefined,
    onSearch: () => undefined,
    ...over,
  });

  test('tests sit under their story; a story with tests toggles them', () => {
    const story = tree[0]?.children[0]?.children[0];
    expect(story).toMatchObject({ id: 'f-button--primary', kind: 'story' });
    expect(story?.children.map((c) => [c.id, c.kind])).toEqual([
      ['f-button--primary:renders', 'test'],
    ]);

    const toggled: string[] = [];
    const onToggle = (k: string) => void toggled.push(k);
    const closed = drawnSidebar(props({ onToggle }));
    expect(closed.querySelector(link('f-button--primary:renders'))).toBeNull();
    closed.querySelector<HTMLElement>('[data-item="f-button--primary"] > [data-arrow]')?.click();
    expect(toggled).toEqual(['f-button--primary']);

    const open = drawnSidebar(props({ selectedId: 'f-button--primary:renders' }));
    const leaf = open.querySelector<HTMLElement>(link('f-button--primary:renders'));
    expect(leaf?.getAttribute('href')).toBe('?path=/story/f-button--primary:renders');
    expect(leaf?.closest('li')?.getAttribute('aria-selected')).toBe('true');

    const searched = drawnSidebar(props({ matches: new Set(['f-button--primary:renders']) }));
    expect(searched.querySelector(link('f-button--primary:renders'))).not.toBeNull();
  });
});
