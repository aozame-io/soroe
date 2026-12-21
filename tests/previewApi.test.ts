import { describe, expect, test } from 'bun:test';

import { defineAddon, definePreviewAddon } from '../src/addon';
import { hrefTo, linkTo, withLinks } from '../src/addons/links/index';
import { withThemeByClassName, withThemeByDataAttribute } from '../src/addons/themes/index';
import { dispatch, hub, runDocsHooks, runStoryHooks } from '../src/client/preview/hub';
import { previewApi } from '../src/previewApi';
import type { IndexEntry, StoryContext } from '../src/types';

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
  };

  test('events go both ways', () => {
    const seen: unknown[] = [];
    const off = previewApi.on('x/ping', (p) => {
      seen.push(p);
    });
    dispatch('x/ping', 1);
    off();
    dispatch('x/ping', 2);
    expect(seen).toEqual([1]);
    previewApi.emit('x/pong', { ok: true });
    expect(posted).toContainEqual(['x/pong', { ok: true }]);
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
    runDocsHooks(entries[0] as IndexEntry);
    for (const off of offs) off();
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
    expect(posted).toContainEqual(['themes/config', { themes: ['a', 'b'], defaultTheme: 'b' }]);
  });

  test('definition helpers are identity functions', () => {
    const def = { id: 'a', preview: './p.ts' };
    expect(defineAddon(def)).toBe(def);
    const prev = { parameters: {} };
    expect(definePreviewAddon(prev)).toBe(prev);
  });
});
