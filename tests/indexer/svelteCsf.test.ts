/** Stories written in Svelte, compiled to CSF, and rendered in happy-dom. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { compile } from 'svelte/compiler';

import { compileSvelteStories, isStoriesFile } from '../../src/compile/svelteCsf/compile';
import { UPDATE_STORY_ARGS } from '../../src/coreEvents';
import { on } from '../../src/previewApi';
import { csfMeta } from '../../src/shared/csf/factoryTags';
import { isRecord } from '../../src/shared/guards';
import { type PreparedStory, prepareStory } from '../../src/story/run/compose';
import { rendererOptions } from '../../src/story/run/rendererOptions';
import { createContext } from '../../src/story/run/storyContext';
import { svelteCsfSnippet } from '../../src/story/svelteCsf/source';
import { flush, setupDom } from '../support/dom';
import { pick } from '../support/helpers';
import { useSvelteClient } from '../support/svelteClient';
import { factory, file, parse } from '../support/svelteCsfFiles';

const FIXTURES = join(import.meta.dir, '../fixtures/svelteCsf');

describe('compiling', () => {
  const js = (code: string): string =>
    compile(code, { filename: 'X.stories.svelte', generate: 'client' }).js.code;
  const compiled = (code: string): string =>
    compileSvelteStories(code, 'X.stories.svelte', parse, js);

  test('only *.stories.svelte files are stories', () => {
    expect([isStoriesFile('/a/X.stories.svelte'), isStoriesFile('/a/X.svelte')]).toEqual([
      true,
      false,
    ]);
  });

  test('defineMeta(): the meta is the default export, with the line numbers kept', () => {
    const out = compiled(file('<Story name="A" />\n<Story name="B c" />'));
    expect(out).toContain('export default __soroe_meta;');
    expect(out).toContain('export const __namedExportsOrder = ["A","BC"];');
    expect(out).toContain('__soroe_story1 as BC');
    expect(out).not.toContain('@soroe/soroe/svelte');
    expect(out.match(/export default/gu)).toHaveLength(1);
  });

  test('preview.meta(): no default export', () => {
    const out = compiled(factory('<S name="A" />'));
    expect(out).not.toContain('export default');
    expect(out).toContain('__soroe_create(X_stories, meta,');
  });

  test('a file without a meta stays a component; one that is not compiled is an error', () => {
    expect(compiled('<p>hi</p>')).toContain('export default function');
    expect(() =>
      compileSvelteStories(file('<Story name="A" />'), 'X.stories.svelte', parse, () => ''),
    ).toThrow('without a component');
  });
});

describe('snippets', () => {
  function onPick(): void {
    // named, as a handler of the project
  }

  test('args take the place of `{...args}`', () => {
    const args = { a: 1, on: true, off: undefined, s: 'x "y"', list: [1], onPick, cb: () => 1 };
    expect(svelteCsfSnippet('<B {...args} />', { on: true, s: 'x' })).toBe('<B on s="x" />');
    expect(svelteCsfSnippet('<B {...args}>k</B>', {})).toBe('<B>k</B>');
    expect(svelteCsfSnippet('<B {...args} />', args)).toBe(
      '<B\n  a={1}\n  on\n  s="x \\"y\\""\n  list={[ 1 ]}\n  onPick={onPick}\n  cb={cb}\n />',
    );
  });

  test('single args, in text and in expressions', () => {
    const args = { t: 'args.x text', o: { k: ['v'] }, m: '<b>', children: 'c' };
    expect(svelteCsfSnippet('<b>{args.t}</b><c p={args.o?.k[0]} q={args.none} />', args)).toBe(
      '<b>args.x text</b><c p={"v"} q={undefined} />',
    );
    expect(svelteCsfSnippet('{args.m}', args)).toBe('{"<b>"}');
    // `children` placed by hand are not a prop too
    expect(svelteCsfSnippet('<b {...args}>{args.children}</b>', { children: 'c' })).toBe(
      '<b>c</b>',
    );
  });

  test('mocks go by their name', async () => {
    const { fn } = await import('../../src/story/testing/spy');
    const nameless = Object.defineProperty(() => 1, 'name', { value: '' });
    expect(svelteCsfSnippet('{f(args.a, args.b)}', { a: fn(), b: nameless })).toBe(
      '{f(fn(), () => {})}',
    );
  });
});

describe('rendering', () => {
  setupDom();
  type Module = Record<string, unknown>;
  let factoryFile: Module = {};
  let edgeFile: Module = {};
  let panelFile: Module = {};
  let settingsFile: Module = {};

  beforeAll(async () => {
    await useSvelteClient();
    const load = async (path: string): Promise<Module> => {
      const mod: unknown = await import(path);
      return isRecord(mod) ? mod : {};
    };
    factoryFile = await load(join(FIXTURES, 'Factory.stories.svelte'));
    edgeFile = await load(join(FIXTURES, 'Edge.stories.svelte'));
    settingsFile = await load(join(FIXTURES, 'Settings.stories.svelte'));
    panelFile = await load(join(import.meta.dir, '../../examples/svelte/src/Panel.stories.svelte'));
  });

  async function show(
    mod: Module,
    name: string,
    args: Record<string, unknown> = {},
    mode: 'story' | 'docs' = 'story',
  ): Promise<{
    el: HTMLElement;
    prepared: PreparedStory;
    play: () => Promise<void>;
    update: (next: Record<string, unknown>) => Promise<void>;
  }> {
    const renderer = await import('../../src/story/renderers/svelte');
    const prepared = prepareStory(
      name,
      mod[name],
      csfMeta(mod),
      {},
      'T',
      rendererOptions(renderer),
    );
    const el = document.createElement('div');
    document.body.append(el);
    const render = async (next: Record<string, unknown>): Promise<void> => {
      const context = createContext(prepared, { ...prepared.initialArgs, ...next }, {}, el, mode);
      await renderer.render(() => prepared.unboundStoryFn(context), el, context);
      await flush();
    };
    await render(args);
    return {
      el,
      prepared,
      update: render,
      play: async () => {
        await prepared.play?.(createContext(prepared, prepared.initialArgs, {}, el) as never);
        await flush();
      },
    };
  }

  const canvas = async (mod: Module, name: string): Promise<HTMLElement> => {
    const { el } = await show(mod, name);
    return el;
  };

  const withoutComments = (node: Node): Node => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.COMMENT_NODE) child.remove();
      else withoutComments(child);
    });
    return node;
  };

  const html = (el: HTMLElement): string =>
    (withoutComments(el.cloneNode(true)) as HTMLElement).innerHTML
      .replaceAll(/\s+/gu, ' ')
      .replaceAll('> <', '><')
      .trim();

  test('a story inherits args, content and play from the one it extends', async () => {
    const child = await show(factoryFile, 'Child');
    expect(html(child.el)).toBe(
      '<section class="accent"><h2>Base</h2><p>base children</p></section><div></div>',
    );
    expect(child.prepared.tags).toEqual([
      'dev',
      'test',
      'meta',
      'base',
      'play-fn',
      'svelte-csf-v5',
      'kid',
    ]);
    await child.play();
    // `play` runs against the component on screen, whose count starts at 1
    expect(child.el.dataset['played']).toBe('2');
    const grandchild = await show(factoryFile, 'Grandchild');
    expect(html(grandchild.el)).toBe('<b>Grandchild: Base accent</b><div></div>');
  });

  test('definePreview(): meta.story() and Story, also after type()', async () => {
    const { definePreview } = await import('../../src/story/renderers/svelte');
    const preview = definePreview({});
    const meta = preview.type<{ args: { extra: number } }>().meta({ args: { extra: 1 } });
    expect(typeof meta.Story).toBe('function');
    expect(meta.story({ args: { extra: 2 } }).composed.args).toEqual({ extra: 2 });
  });

  test('new args reach the mounted story', async () => {
    const { el, update } = await show(factoryFile, 'BaseStory');
    const heading = el.querySelector('h2');
    await update({ title: 'Changed' });
    expect(el.querySelector('h2')).toBe(heading);
    expect(heading?.textContent).toBe('Changed');
  });

  test('`asChild` shows the children alone, `asChild={false}` turns it off again', async () => {
    expect(html(await canvas(factoryFile, 'Plain'))).toBe('<div><i>plain</i></div>');
    expect(html(await canvas(factoryFile, 'NotPlain'))).toBe(
      '<div><section class="plain"><h2>Meta</h2><i>plain</i></section></div>',
    );
  });

  test('args that read the state of the file are sent to the Controls when it changes', async () => {
    const updates: unknown[] = [];
    const stop = on(UPDATE_STORY_ARGS, (payload: unknown) => {
      updates.push(payload);
    });
    const docs = await show(factoryFile, 'Live', {}, 'docs');
    docs.el.querySelector('button')?.click();
    await flush();
    expect(updates).toEqual([]);
    const { el } = await show(factoryFile, 'Live');
    el.querySelector('button')?.click();
    await flush();
    expect(updates).toEqual([{ storyId: 't--live', updatedArgs: { title: 'n2' } }]);
    stop();
  });

  test('a state that goes back to where it started is sent too', async () => {
    const titles: unknown[] = [];
    const stop = on(UPDATE_STORY_ARGS, (payload: unknown) => {
      titles.push(pick(payload, 'updatedArgs', 'title'));
    });
    const { el } = await show(settingsFile, 'Toggle');
    // oxlint-disable-next-line no-restricted-syntax -- 押すたびに届くのを順に見る
    for (const expected of [['on'], ['on', 'off'], ['on', 'off', 'on']]) {
      el.querySelector('button')?.click();
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush();
      expect(titles).toEqual(expected);
    }
    stop();
  });

  test('descriptions from comments join the parameters that are already there', async () => {
    const { prepared } = await show(settingsFile, 'Named');
    expect(prepared.name).toBe('Named by hand');
    expect(prepared.initialArgs).toEqual({ title: 'Own' });
    expect(prepared.parameters).toMatchObject({
      layout: 'fullscreen',
      backgrounds: { value: 'dark' },
      docs: {
        toc: true,
        source: { language: 'svelte' },
        description: { component: 'What the file says.', story: 'What the story says.' },
      },
    });
    const described = await show(settingsFile, 'Described');
    expect(pick(described.prepared.parameters, 'docs', 'description', 'story')).toBe('Its own.');
  });

  test('descriptions come from the comments, snippets from the markup', async () => {
    const { sourceSnippet } = await import('../../src/story/renderers/svelte');
    const { prepared } = await show(panelFile, 'WithChildren');
    expect(prepared.parameters['docs']).toEqual({
      description: {
        component: 'A box that opens and closes. These stories are written in Svelte.',
        story: 'The children go to the component of the meta.',
      },
    });
    expect(sourceSnippet(undefined, { title: 'T' }, 'x', prepared.parameters)).toBe(
      '<Panel title="T">\n  <p>I am inside</p>\n</Panel>',
    );
  });

  test('stories without anything to render say so', async () => {
    expect(html(await canvas(edgeFile, 'Nothing'))).toContain('Nothing to render');
    expect(html(await canvas(edgeFile, 'OnlyChildren'))).toBe('text');
  });

  test('the templates of the example', async () => {
    expect(html(await canvas(panelFile, 'SharedTemplate'))).toContain('accent tone');
    expect(html(await canvas(panelFile, 'InlineTemplate'))).toContain('Inline template: Inline');
    expect(html(await canvas(panelFile, 'ArgsOnly'))).toContain('<section');
  });
});
