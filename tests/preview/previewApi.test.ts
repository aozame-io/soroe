import { describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';

import { previewApi } from '../../src/previewApi';
import type { IndexEntry, StoryContext } from '../../src/shared/types';
import { definePreviewAddon } from '../../src/story/run/addon';
import { dispatch, hub, runDocsHooks, runStoryHooks } from '../../src/story/run/hub';
import { hrefTo, linkTo, withLinks } from '../../src/ui/addons/links/index';
import { withThemeByClassName, withThemeByDataAttribute } from '../../src/ui/addons/themes/index';

const ctx = (globals: Record<string, unknown>) =>
  ({ globals, parameters: {}, args: {} }) as unknown as StoryContext;

describe('preview API and links', () => {
  const posted: [string, unknown][] = [];
  const navigated: unknown[] = [];
  const entries: IndexEntry[] = [
    {
      id: 'inputs-button--primary',
      title: 'Inputs/Button',
      name: 'Primary',
      exportName: 'Primary',
      importPath: './b.stories.ts',
      type: 'story',
      tags: [],
    },
  ];
  let rerendered = 0;
  hub().bridge = {
    post: (event, payload) => {
      posted.push([event, payload]);
    },
    navigate: (target) => {
      navigated.push(target);
    },
    rerender: () => {
      rerendered += 1;
    },
    context: () => ctx({ theme: 'dark' }),
    entries: () => entries,
    storyUrl: (id) => `iframe.html?id=${id}&globals=theme:dark`,
  };

  test('events go both ways', () => {
    const seen: unknown[] = [];
    const off = previewApi.on('x/ping', (p) => {
      seen.push(p);
    });
    dispatch('x/ping', [1]);
    off();
    dispatch('x/ping', [2]);
    expect(seen).toEqual([1]);
    previewApi.emit('x/pong', { ok: true });
    expect(posted).toContainEqual(['x/pong', [{ ok: true }]]);
  });

  test('lifecycle hooks run, and a failing hook does not break the others', async () => {
    const calls: string[] = [];
    const offs = [
      previewApi.onStoryRendered(() => calls.push('rendered')),
      previewApi.onStoryFinished(() => {
        throw new Error('boom');
      }),
      previewApi.onStoryFinished(() => calls.push('finished')),
      previewApi.onStoryCleanup(() => calls.push('cleanup')),
      previewApi.onDocsRendered(() => calls.push('docs')),
    ];
    const c = ctx({});
    await runStoryHooks('rendered', c);
    await runStoryHooks('finished', c);
    await runStoryHooks('cleanup', c);
    runDocsHooks(entries[0] as IndexEntry, {});
    offs.forEach((off) => {
      off();
    });
    expect(calls).toEqual(['rendered', 'finished', 'cleanup', 'docs']);
  });

  test('context, entries, rerender and navigate go through the runtime', () => {
    expect(previewApi.currentContext()?.globals).toEqual({ theme: 'dark' });
    expect(previewApi.indexEntries()).toBe(entries);
    previewApi.rerender();
    expect(rerendered).toBe(1);
    previewApi.navigate({ storyId: 'a--b' });
    expect(navigated.at(-1)).toEqual({ storyId: 'a--b' });
  });

  test('storyFrame shows a story with the globals on screen', () => {
    const frame = { loading: '', src: '', title: '' };
    const had = Reflect.get(globalThis, 'document') as unknown;
    Reflect.set(globalThis, 'document', { createElement: () => frame });
    previewApi.storyFrame('inputs-button--primary');
    Reflect.set(globalThis, 'document', had);
    expect(frame).toEqual({
      loading: 'lazy',
      src: 'iframe.html?id=inputs-button--primary&globals=theme:dark',
      title: 'Inputs/Button: Primary',
    });
  });

  test('args for a story in a frame that cannot be sent are refused at once', () => {
    const frame = { contentWindow: null } as unknown as HTMLIFrameElement;
    expect(() => {
      previewApi.updateFrameArgs(frame, { onClick: () => undefined });
    }).toThrow();
  });

  test('walkPlay plays a story in an iframe that is on the page', async () => {
    const frame = { isConnected: false, src: '' } as HTMLIFrameElement;
    const end = await previewApi.walkPlay(frame, 'inputs-button--primary', () => undefined);
    expect(end).toEqual({ status: 'stopped', error: 'The iframe is not on the page.' });
    expect(frame.src).toBe('');
  });

  test('linkTo, hrefTo and withLinks', async () => {
    linkTo('Inputs/Button', 'Primary')();
    expect(navigated.at(-1)).toEqual({ title: 'Inputs/Button', name: 'Primary' });
    linkTo(String)('Other');
    expect(navigated.at(-1)).toEqual({ title: 'Other' });
    expect(await hrefTo('Inputs/Button', 'Primary')).toBe('./?path=/story/inputs-button--primary');
    expect(await hrefTo('New', 'One')).toBe('./?path=/story/new--one');
    expect(withLinks(() => 'story', ctx({}))).toBe('story');
  });

  test('theme decorators announce their themes and render the story without a DOM', () => {
    const Story = () => 'story';
    const byClass = withThemeByClassName({ themes: { light: '', dark: 'dark x' } });
    const byAttr = withThemeByDataAttribute({ themes: { a: 'a', b: 'b' }, defaultTheme: 'b' });
    expect(byClass(Story, ctx({ theme: 'dark' }))).toBe('story');
    expect(byAttr(Story, ctx({}))).toBe('story');
    expect(posted).toContainEqual([
      'storybook/themes/REGISTER_THEMES',
      [{ themes: ['a', 'b'], defaultTheme: 'b' }],
    ]);
  });

  test('withThemeFromJSXProvider wraps the story in the provider with the theme', async () => {
    const { withThemeFromJSXProvider } = await import('../../src/ui/addons/themes/react');
    const { isValidElement } = await import('react');
    const Story = () => 'story';
    function Provider({ children }: { children?: ReactNode }): ReactNode {
      return children;
    }
    function Global(): null {
      return null;
    }
    const withProvider = withThemeFromJSXProvider({
      themes: { light: { c: 1 }, dark: { c: 2 } },
      defaultTheme: 'light',
      Provider,
      GlobalStyles: Global,
    });
    const out: unknown = withProvider(Story, ctx({ theme: 'dark' }));
    expect(isValidElement(out) && out.type === Provider).toBe(true);
    expect(isValidElement(out) ? out.props : undefined).toMatchObject({ theme: { c: 2 } });
    const bare: unknown = withThemeFromJSXProvider({ themes: { only: 1 } })(Story, ctx({}));
    expect(isValidElement(bare)).toBe(true);
  });

  test('definePreviewAddon is an identity function', () => {
    const prev = { parameters: {} };
    expect(definePreviewAddon(prev)).toBe(prev);
  });
});
