/** Stories written in Svelte, as read for the index. */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { dedent } from '../../src/compile/svelteCsf/ast';
import { svelteIndexer } from '../../src/compile/svelteCsf/indexer';
import { parseSvelteStories, type SvelteStories } from '../../src/compile/svelteCsf/parse';
import { allTags } from '../../src/compile/svelteCsf/story';
import { storyNameToExportName } from '../../src/story/svelteCsf/names';
import { factory, file, parse } from '../support/svelteCsfFiles';

const FIXTURES = join(import.meta.dir, '../fixtures/svelteCsf');

const read = (code: string): SvelteStories | undefined =>
  parseSvelteStories(code, 'X.stories.svelte', parse);

const rawCodes = (code: string): string[] => read(code)?.stories.map((s) => s.rawCode) ?? [];

describe('names', () => {
  test('a story name becomes a PascalCase export name', () => {
    expect(
      ['Primary', 'my story!', 'With HTTPServer', 'v2 beta'].map(storyNameToExportName),
    ).toEqual(['Primary', 'MyStory', 'WithHTTPServer', 'V2Beta']);
  });
});

describe('reading a stories file', () => {
  test('meta, names, tags and comments', () => {
    const found = read(`<script module lang="ts">
  import { defineMeta as define } from '@storybook/sveltekit';
  import * as Input from './input';
  /** A text field. */
  const { Story: S } = define({
    'title': 'Forms/Input' as const,
    id: 'input',
    component: Input.Text,
    tags: ['autodocs'] satisfies string[],
    play: () => {},
  });
</script>

<!-- far away -->
<p>text</p>
<S name="First one" tags={['a']} play={() => {}} />
<!--
  Two
    lines
-->
<S exportName="Second" />
<div><S name={'Nested'} /></div>
<Other name="Not a story" />`);
    expect(found?.meta).toEqual({
      title: 'Forms/Input',
      id: 'input',
      tags: ['autodocs', 'play-fn'],
      description: 'A text field.',
    });
    expect(found?.stories).toMatchObject([
      {
        exportName: 'FirstOne',
        name: 'First one',
        tags: ['a', 'play-fn'],
        description: undefined,
        parent: undefined,
      },
      {
        exportName: 'Second',
        name: undefined,
        tags: [],
        description: 'Two\n  lines',
        parent: undefined,
      },
      { exportName: 'Nested', name: 'Nested', tags: [], description: undefined, parent: undefined },
    ]);
    expect(found?.stories[0]?.rawCode).toBe('<Input.Text {...args} />');
  });

  test('the markup each story renders', () => {
    expect(
      rawCodes(
        file(
          `{#snippet shared(args)}
  <Button {...args}>shared</Button>
{/snippet}
{#snippet fallback(args)}<b>{args.label}</b>{/snippet}
<Story name="A" />
<Story name="B" template={shared} />
<Story name="C"><i>1</i>
  <i>2</i></Story>
<Story name="D" asChild><Button /></Story>
<Story name="E">{#snippet template()}<u>own</u>{/snippet}</Story>`,
          '{ component: Button, render: fallback }',
        ),
      ),
    ).toEqual([
      '<b>{args.label}</b>',
      '<Button {...args}>shared</Button>',
      '<Button {...args}>\n  <i>1</i>\n  <i>2</i>\n</Button>',
      '<Button />',
      '<u>own</u>',
    ]);
    expect(rawCodes(file('<Story name="A" /><Story name="B">text</Story>', '{}'))).toEqual([
      '',
      'text',
    ]);
  });

  test('`extend` of preview.meta(): parents, inherited tags and content', () => {
    const found = read(
      factory(`<S name="Two" extend="One" tags={['two']} />
<S name="One" tags={['one']} asChild><i>1</i></S>
<S name="Three" extend="Two" asChild={false} />`),
    );
    const stories = found?.stories ?? [];
    expect(stories.map((s) => s.parent)).toEqual(['One', undefined, 'Two']);
    expect(stories.map((s) => allTags(s, stories))).toEqual([
      ['one', 'two'],
      ['one'],
      ['one', 'two'],
    ]);
    expect(stories.map((s) => s.rawCode)).toEqual([
      '<i>1</i>',
      '<i>1</i>',
      '<Button {...args}>\n  <i>1</i>\n</Button>',
    ]);
  });

  test('a component without a meta is not a stories file', () => {
    expect(read('<p>hi</p>')).toBeUndefined();
    expect(read('<script>let a = 1;</script><p>{a}</p>')).toBeUndefined();
  });

  test('styles for a preprocessor are passed over, other syntax errors are reported', () => {
    const scss = '\n<style lang="scss">\n$c: red;\n.a { @include b($c); // }\n</style>';
    expect(read(`${file('<Story name="A" />')}\n<!-- <style> -->${scss}`)?.stories).toHaveLength(1);
    expect(() => read(`${file('<Story name="A" /><b>')}${scss}`)).toThrow();
    expect(() => read(file('<b>'))).toThrow();
  });

  test.each([
    ['needs a `name`', file('<Story />')],
    ['must be a string literal', file('<Story name={label} />')],
    ['must be a string literal', file('<Story name="A {b}" />')],
    ['not a valid export name', file('<Story exportName="default" />')],
    ['not a valid export name', file('<Story name="A" exportName="a-b" />')],
    ['two stories have the export name "A"', file('<Story name="A" /><Story name="a" />')],
    ['both a `template` and children', file('<Story name="A" template={t}>x</Story>')],
    ['both `asChild` and a `template`', file('<Story name="A" asChild template={t} />')],
    ['`asChild` but no children', file('<Story name="A" asChild />')],
    ['array of string literals', file('<Story name="A" tags="a" />')],
    ['array of string literals', file('<Story name="A" tags={[a]} />')],
    ['needs `preview.meta()`', file('<Story name="A" /><Story name="B" extend="A" />')],
    ['no story has that `name`', factory('<S name="A" extend="B" />')],
    [
      'Did you mean extend="One two"',
      factory('<S name="One two" /><S name="A" extend="OneTwo" />'),
    ],
    [
      'more than one story',
      factory('<S name="A" extend="B" /><S name="B" /><S name="B" exportName="C" />'),
    ],
    ['in a cycle', factory('<S name="A" extend="B" /><S name="B" extend="A" />')],
    ['`title` of the meta must be a string', file('<Story name="A" />', '{ title: TITLE }')],
    ['must be an object literal', file('<Story name="A" />', 'meta')],
    [
      'no `const { Story } = defineMeta',
      "<script module>import { defineMeta } from '@soroe/soroe/svelte'; defineMeta({});</script>",
    ],
    [
      'take `Story` out of the call',
      "<script module>import { defineMeta } from '@soroe/soroe/svelte'; const m = defineMeta({});</script>",
    ],
    [
      'one meta',
      "<script module>import { defineMeta } from '@soroe/soroe/svelte'; import p from './preview.ts'; const { Story } = defineMeta({}); const m = p.meta({});</script>",
    ],
    ['needs `import preview', '<script module>const { Story } = preview.meta({});</script>'],
    [
      'in <script module>, not in <script>',
      "<script>import { defineMeta } from '@soroe/soroe/svelte'; const { Story } = defineMeta({});</script>",
    ],
    [
      'old Svelte CSF are not supported',
      "<script>import { Meta } from '@storybook/addon-svelte-csf';</script><Meta />",
    ],
  ])('reports: %s', (message, code) => {
    expect(() => read(code)).toThrow(message);
  });

  test('dedent keeps the relative indentation', () => {
    expect(dedent('a\n    b\n      c\n')).toBe('a\nb\n  c');
    expect(dedent('a')).toBe('a');
  });
});

describe('indexer', () => {
  const makeTitle = (title?: string): string => title ?? 'Auto';

  test('entries as Storybook makes them', async () => {
    const entries = await svelteIndexer.createIndex(join(FIXTURES, 'Factory.stories.svelte'), {
      makeTitle,
    });
    expect(entries.map((e) => e.exportName)).toEqual([
      'Child',
      'BaseStory',
      'Grandchild',
      'Plain',
      'NotPlain',
      'Live',
    ]);
    expect(entries[0]).toEqual({
      type: 'story',
      exportName: 'Child',
      name: 'Child',
      title: 'Auto',
      metaId: undefined,
      tags: ['meta', 'base', 'play-fn', 'kid', 'svelte-csf-v5'],
      metaTags: ['meta', 'svelte-csf-v5'],
    });
  });

  test('a file without a meta is an error', async () => {
    const indexing = svelteIndexer.createIndex(join(FIXTURES, 'Box.svelte'), { makeTitle });
    await expect(indexing).rejects.toThrow('defineMeta');
  });
});
