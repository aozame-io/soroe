/** @soroe/addon-compose: the code of a screen, and what the panel knows of a story. */
import { describe, expect, test } from 'bun:test';

import { codeOf, nameOf } from '../../../packages/addon-compose/src/code';
import { readScreen } from '../../../packages/addon-compose/src/file';
import { partInfo } from '../../../packages/addon-compose/src/parts';
import { find, insert, type ScreenNode } from '../../../packages/addon-compose/src/tree';
import type { LoadedStory } from '../../../src/previewApi';

const { root } = readScreen({
  title: 'Pages/Home',
  root: {
    layout: 'column',
    children: [
      { layout: 'heading', props: { text: 'Hi' } },
      { layout: 'row', children: [{ story: 'a--one' }, { story: 'a--two', props: { n: 2 } }] },
    ],
  },
});
const leaf = (id: string): ScreenNode => ({
  id,
  part: { story: 'b--new' },
  props: {},
  children: [],
});

function Button(): null {
  return null;
}
const story = (over: Partial<LoadedStory>): LoadedStory => ({
  id: 'a--one',
  title: 'Parts/Button',
  name: 'One',
  component: Button,
  args: {},
  argTypes: {},
  parameters: {},
  customRender: false,
  module: {},
  prepare: () => Promise.resolve({ loaded: {}, cleanup: () => Promise.resolve() }),
  render: () => null,
  ...over,
});

describe('the code', () => {
  const stories = {
    'a--one': story({ args: { label: 'Buy', primary: true, size: 2, onClick: () => undefined } }),
    'a--two': story({ id: 'a--two', title: 'Parts/Card', args: { children: 'Hello' } }),
  };

  test('the layouts are elements, the stories their components with all their args', () => {
    expect(codeOf(root, stories)).toBe(
      [
        // Too long for one line
        '<div',
        '  style={{ display: "flex", flexDirection: "column", gap: "16px", alignItems: "stretch" }}',
        '>',
        '  <h2>Hi</h2>',
        '  <div',
        '    style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center", justifyContent: "start" }}',
        '  >',
        '    <Button label="Buy" primary size={2} onClick={() => {}} />',
        '    <Card n={2}>',
        '      Hello',
        '    </Card>',
        '  </div>',
        '</div>',
      ].join('\n'),
    );
  });

  test('children of the screen come instead of the story’s own', () => {
    const tree = insert(root, leaf('new'), { parent: 'root.1.1', index: 0 });
    expect(
      codeOf(find(tree, 'root.1.1') ?? root, { ...stories, 'b--new': story({ title: 'Tag' }) }),
    ).toBe('<Card n={2}>\n  <Tag />\n</Card>');
  });

  test('what cannot be written is said', () => {
    const one = find(root, 'root.1.0') ?? root;
    expect(codeOf(one, {})).toBe('{/* There is no story "a--one" */}');
    expect(codeOf(one, { 'a--one': story({ customRender: true }) })).toBe(
      '{/* The story Parts/Button: One */}',
    );
    const args = {
      text: 'a "b"',
      when: new Date(0),
      list: [1n, null],
      box: { 'a-b': undefined, c: {} },
      node: { $$typeof: 1 },
      children: [1],
    };
    expect(codeOf(one, { 'a--one': story({ args }) })).toBe(
      [
        '<Button',
        String.raw`  text={"a \"b\""}`,
        '  when={new Date("1970-01-01T00:00:00.000Z")}',
        '  list={[1n, null]}',
        '  box={{ "a-b": undefined, c: {} }}',
        '  node={undefined /* set in the story */}',
        '>',
        '  {[1]}',
        '</Button>',
      ].join('\n'),
    );
    expect(
      codeOf(readScreen({ root: { layout: 'text', props: { text: ' {a} ' } } }).root, {}),
    ).toBe('<p>{" {a} "}</p>');
  });

  test('the name of a component is the one of its title', () => {
    expect(nameOf({ title: 'Parts/Stat Card', component: Button })).toBe('StatCard');
    expect(nameOf({ title: 'parts/ボタン', component: Button })).toBe('Button');
    expect(nameOf({ title: 'x', component: 'my-button' })).toBe('my-button');
    expect(nameOf({ title: 'x', component: { name: 'Memo' } })).toBe('Memo');
    expect(nameOf({ title: 'x', component: undefined })).toBe('Component');
  });
});

describe('what the panel knows of a story', () => {
  test('a control becomes a field; what has none, or no value that can be written, does not', () => {
    const info = partInfo(
      story({
        args: {
          label: 'Buy',
          size: 2,
          tone: 'info',
          on: true,
          icon: { $$typeof: 1 },
          box: { a: 1 },
        },
        argTypes: {
          label: { control: { type: 'text' } },
          size: { control: { type: 'range' } },
          tone: { control: 'select', options: ['info', 'bad', null] },
          on: { control: { type: 'boolean' } },
          icon: { control: { type: 'object' } },
          box: { control: { type: 'object' } },
          color: { control: { type: 'color' } },
          when: { control: { type: 'date' } },
          hidden: { control: false },
          off: { control: { type: 'text' }, table: { disable: true } },
          empty: { control: { type: 'radio' }, options: [] },
          slot: { control: { type: 'object' }, type: { name: 'other', value: 'ReactNode' } },
          plain: {},
        },
      }),
    );
    expect(info.fields).toEqual([
      { name: 'label', kind: 'text' },
      { name: 'size', kind: 'number' },
      { name: 'tone', kind: 'select', options: ['info', 'bad'] },
      { name: 'on', kind: 'boolean' },
      { name: 'box', kind: 'json' },
      { name: 'color', kind: 'text' },
    ]);
    expect(info.values).toEqual({ label: 'Buy', size: 2, tone: 'info', on: true, box: { a: 1 } });
    expect(info).toMatchObject({ name: 'Button', holds: false, customRender: false });
  });

  test('a story holds parts when its component takes children that are no text', () => {
    const children = { type: { name: 'other' as const, value: 'ReactNode' } };
    expect(partInfo(story({ argTypes: { children } })).holds).toBe(true);
    expect(partInfo(story({ argTypes: { children } })).fields).toEqual([]);
    expect(partInfo(story({ argTypes: { children }, args: { children: 'Hi' } })).holds).toBe(false);
    expect(partInfo(story({ argTypes: { children: { type: 'string' } } })).holds).toBe(false);
    expect(partInfo(story({ argTypes: { children: { type: { name: 'function' } } } })).holds).toBe(
      false,
    );
    expect(partInfo(story({})).holds).toBe(false);
  });

  test('`parameters.compose.container` says it for sure, but not for a story that draws itself', () => {
    const yes = { compose: { container: true } };
    expect(partInfo(story({ parameters: yes })).holds).toBe(true);
    expect(partInfo(story({ parameters: yes, customRender: true })).holds).toBe(false);
    const children = { type: { name: 'other' as const, value: 'ReactNode' } };
    const no = { compose: { container: false } };
    expect(partInfo(story({ argTypes: { children }, parameters: no })).holds).toBe(false);
    expect(
      partInfo(story({ customRender: true, argTypes: { label: { control: 'text' } } })).fields,
    ).toEqual([]);
  });
});
