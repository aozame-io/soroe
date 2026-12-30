/** @jsxRuntime automatic */
/** @jsxImportSource react */
/** A story drawn from the code that the reader writes in the Code tab (React, in happy-dom). */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { StorySource, ToManager } from '../../src/shared/channel/channel';
import type { IndexEntry, RendererModule } from '../../src/shared/types';
import { STORY_SCOPES, STORY_SOURCES } from '../../src/story/run/hookNames';
import type { Controller } from '../../src/ui/preview/controller';
import { isEditable } from '../../src/ui/preview/edited/story';
import { setupDom } from '../support/dom';

setupDom(
  '<div id="storybook-root"></div><div id="docs-root" hidden></div><div id="error-display" hidden><h1></h1><p id="error-hint"></p><pre id="error-message"></pre><pre id="error-stack"></pre></div>',
);

type Props = { label: string; tone?: string; icon?: unknown; onClick?: () => void };
function Button({ label, tone = 'plain', icon, onClick }: Props) {
  return (
    <button type="button" data-tone={tone} onClick={onClick}>
      {icon as string}
      {label}
    </button>
  );
}
function Icon({ name = 'none' }: { name?: string }) {
  return <i>{name}</i>;
}

const importPath = './Button.stories.tsx';
const entry = (exportName: string): IndexEntry => ({
  id: `button--${exportName.toLowerCase()}`,
  title: 'Button',
  name: exportName,
  type: 'story',
  importPath,
  exportName,
  tags: ['dev', 'test'],
});
const ID = 'button--one';
const TWO = 'button--two';
const TWO_CODE = 'export const Two: Story = {\n  render: (args) => <b>{args.label}</b>,\n};';
const clicks: string[] = [];
const stories = {
  default: { title: 'Button', component: Button },
  One: {
    args: { label: 'Hi', icon: <Icon name="star" />, onClick: () => void clicks.push('own') },
  },
  Two: { args: { label: 'two' }, render: (args: Props) => <b>{args.label}</b> },
};

const posts: ToManager[] = [];
let controller: Controller;
let renderer: RendererModule;
const html = (): string => document.querySelector('#storybook-root')?.innerHTML ?? '';
const button = (): HTMLElement | null => document.querySelector('#storybook-root button');
const last = <Type extends ToManager['type']>(type: Type) =>
  posts.findLast((msg): msg is Extract<ToManager, { type: Type }> => msg.type === type);
const checked = (): string | undefined => last('codeChecked')?.error;
const source = (): StorySource | undefined => last('storyPrepared')?.source;

beforeAll(async () => {
  renderer = await import('../../src/story/renderers/react');
  const { createController } = await import('../../src/ui/preview/controller');
  Reflect.set(globalThis, Symbol.for(STORY_SOURCES), new Map([[importPath, { Two: TWO_CODE }]]));
  const gone = (): never => {
    throw new ReferenceError('renamed is not defined');
  };
  const scope = { Icon: () => Icon, helper: () => (n: number) => n * 2, renamed: gone };
  Reflect.set(globalThis, Symbol.for(STORY_SCOPES), new Map([[importPath, scope]]));
  controller = createController({
    index: { v: 5, entries: { [ID]: entry('One'), [TWO]: entry('Two') } },
    renderer,
    preview: {},
    globals: {},
    load: () => Promise.resolve(stories),
    post: (msg) => {
      posts.push(msg);
    },
  });
});

afterEach(() => {
  posts.length = 0;
  clicks.length = 0;
});

test('the tags of the tab can be changed, and what was not touched stays the arg itself', async () => {
  await controller.select(ID, 'story');
  const shown = source();
  expect(shown?.editable).toBe(true);
  const code = shown?.code ?? '';
  expect(code).toContain('onClick={() => {}}');
  expect(code).toContain('icon={<Icon />}');
  await controller.editCode(ID, code.replace('label="Hi"', 'label="Changed" tone="red"'));
  expect(checked()).toBeUndefined();
  expect(html()).toBe('<button type="button" data-tone="red"><i>star</i>Changed</button>');
  button()?.click();
  expect(clicks).toEqual(['own']);
  expect(posts.some((msg) => msg.type === 'action')).toBe(true);
  // The tab hears the code of the file, to go back to
  expect(source()?.code).toBe(code);
});

test('names of the story file, hooks and fragments are in reach', async () => {
  await controller.select(ID, 'story');
  const code = `<>
  <Button label={String(helper(21))} />
  <Icon name={useState<string>('new')[0]} />
  {args.label}
</>;`;
  await controller.editCode(ID, code);
  expect(html()).toContain('42</button><i>new</i>Hi');
});

test('code with an error says where, and leaves the last one that worked', async () => {
  await controller.select(ID, 'story');
  await controller.editCode(ID, '<Button label="good" />');
  await controller.editCode(ID, '<Button\n  label={"x" />');
  expect(checked()).toStartWith('Line 2, column ');
  await controller.editCode(ID, '<Button label={ />');
  expect(checked()).toStartWith('Line 1, column 18');
  // Something is missing at the end: what is put around the code is no place of it
  await controller.editCode(ID, '<Button\n  label="x" ');
  expect(checked()).toStartWith('Line 2, column 12: ');
  await controller.editCode(ID, 'export default 1');
  expect(checked()).toBeDefined();
  expect(html()).toContain('good');
});

test('an error in the own code of a story is told where it is, not where its function starts', async () => {
  await controller.select(TWO, 'story');
  const place = async (code: string): Promise<string | undefined> => {
    await controller.editCode(TWO, code);
    return checked()?.split(':')[0];
  };
  expect(await place('export const Two: Story = {\n  render: (args) => <b c={ />,\n};')).toBe(
    'Line 2, column 29',
  );
  const inner = `export const Two: Story = {
  render: ({ a }: { a: () => void }, b): Node => {
    const f = (
      x: string,
    ) => x +;
    return f;
  },
};`;
  expect(await place(inner)).toBe('Line 5, column 13');
});

test('an emptied field draws nothing, and is no error', async () => {
  await controller.select(ID, 'story');
  await controller.editCode(ID, '  \n');
  expect(checked()).toBeUndefined();
  expect(html()).toBe('');
});

test('without code the story is as its file has it', async () => {
  await controller.select(ID, 'story');
  const before = html();
  await controller.editCode(ID, '<Icon />');
  expect(html()).toBe('<i>none</i>');
  await controller.editCode(ID);
  expect(html()).toBe(before);
});

test('the own code of a story takes its place, with the args that the user changed', async () => {
  await controller.select(TWO, 'story');
  expect(source()).toEqual({ code: TWO_CODE, language: 'tsx', editable: true });
  await controller.updateArgs({ label: 'typed' });
  const code = `export const Two: Story = {
  args: { tone: 'x' } satisfies Partial<Props>,
  render: ({ label, tone }) => <u>{label}{tone}</u>,
};`;
  await controller.editCode(TWO, code);
  expect(html()).toBe('<u>typedx</u>');
  expect(last('storyPrepared')?.initialArgs).toEqual({ tone: 'x' });
  await controller.updateArgs({ label: 'again' });
  expect(html()).toBe('<u>againx</u>');
  await controller.rerun();
  expect(html()).toBe('<u>againx</u>');
});

test('what the code cannot do is said: imports, and no story at all', async () => {
  await controller.select(TWO, 'story');
  const code = "import { x } from './x';\nexport const Two = { render: () => x };";
  await controller.editCode(TWO, code);
  expect(checked()).toStartWith('./x cannot be imported here.');
  await controller.editCode(TWO, 'export type X = 1;');
  expect(checked()).toBe('export const Two = …');
});

test('a story is opened with the code written before, or as it is when that has an error', async () => {
  await controller.select(ID, 'story', { storyCode: '<Icon name="kept" />' });
  expect(html()).toBe('<i>kept</i>');
  await controller.select(ID, 'story', { storyCode: '<Icon' });
  expect(html()).toContain('Hi');
  expect(checked()).toBeDefined();
});

test('a function written in Controls stays while the code is edited, and also after going back', async () => {
  const called: unknown[] = [];
  Reflect.set(globalThis, 'told', (value: unknown) => called.push(value));
  await controller.select(ID, 'story');
  const code = source()?.code ?? '';
  await controller.setCode('onClick', '() => globalThis.told("written")');
  await controller.editCode(ID, code.replace('label="Hi"', 'label="Changed"'));
  expect(html()).toContain('Changed');
  button()?.click();
  await controller.editCode(ID);
  expect(html()).toContain('Hi');
  button()?.click();
  expect(called).toEqual(['written', 'written']);
  expect(clicks).toEqual([]);
  expect(last('storyPrepared')?.code).toEqual({
    onClick: { text: '() => globalThis.told("written")' },
  });
});

test('code for a story that is gone, or that was written on, is not drawn', async () => {
  await controller.select(ID, 'story');
  const before = html();
  await controller.editCode(TWO, '<Icon />');
  expect(html()).toBe(before);
  const first = controller.editCode(ID, '<Icon name="first" />');
  const second = controller.editCode(ID, '<Icon name="second" />');
  await Promise.all([first, second]);
  expect(html()).toBe('<i>second</i>');
  expect(posts.filter((msg) => msg.type === 'codeChecked')).toHaveLength(1);
});

test('only scripts that the renderer can draw are editable', () => {
  const tags = { code: '<Button />', language: 'tsx' };
  const own = { code: TWO_CODE, language: 'ts' };
  const plain: RendererModule = { render: renderer.render, unmount: renderer.unmount };
  const ts = { ...entry('One'), importPath: './a.stories.ts' };
  expect(isEditable({ ...tags, language: 'html' }, entry('One'), renderer)).toBe(false);
  expect(isEditable(tags, ts, plain)).toBe(false);
  expect(isEditable(own, ts, plain)).toBe(true);
  expect(isEditable(own, entry('One'), plain)).toBe(false);
  expect(isEditable(own, ts, { ...plain, reloadOnUpdate: true })).toBe(false);
  expect(isEditable(own, { ...ts, subtype: 'test' }, renderer)).toBe(false);
});
