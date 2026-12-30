import { afterAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { resolveStoryId } from '../../src/shared/csf/storyLinks';
import type { Decorator, IndexEntry, StoryContext } from '../../src/shared/types';
import { createContext, prepareStory } from '../../src/story/run/compose';
import { composeStory, setProjectAnnotations } from '../../src/story/run/portable';
import { composeProjectAnnotations } from '../../src/story/run/projectAnnotations';
import { designsOf, figmaImagesRequest, figmaTarget } from '../../src/ui/addons/design/spec';
import {
  rewriteSelector,
  splitSelectors,
  statesIn,
} from '../../src/ui/addons/pseudoStates/rewrite';
import { pickTheme, withTheme } from '../../src/ui/addons/themes/index';

const tmp = join(tmpdir(), `soroe-addons-${process.pid}`);
afterAll(() => rm(tmp, { recursive: true, force: true }));

const ctx = (globals: Record<string, unknown>, parameters: Record<string, unknown> = {}) =>
  ({ globals, parameters, args: {} }) as unknown as StoryContext;

describe('composeProjectAnnotations', () => {
  const tag =
    (name: string): Decorator =>
    (Story) =>
      `${name}(${String(Story())})`;

  test('addon annotations come first, the user preview wins and wraps them', () => {
    const addon = {
      decorators: [tag('addon')],
      parameters: { a: { x: 1, y: 1 }, layout: 'padded' },
      globalTypes: { locale: { toolbar: { items: ['en', 'ja'] } } },
      initialGlobals: { locale: 'en', theme: 'light' },
      args: { size: 'm' },
      tags: ['addon'],
    };
    const user = {
      decorators: [tag('user')],
      parameters: { a: { y: 2 } },
      initialGlobals: { theme: 'dark' },
      tags: ['addon', 'user'],
    };
    const merged = composeProjectAnnotations([addon, user]);
    expect(merged.parameters).toEqual({ a: { x: 1, y: 2 }, layout: 'padded' });
    expect(merged.initialGlobals).toEqual({ locale: 'en', theme: 'dark' });
    expect(Object.keys(merged.globalTypes ?? {})).toEqual(['locale']);
    expect(merged.tags).toEqual(['addon', 'user']);

    const prepared = prepareStory('Basic', { render: () => 'story' }, { title: 'X' }, merged);
    const el = {} as HTMLElement;
    expect(prepared.unboundStoryFn(createContext(prepared, {}, {}, el))).toBe('user(addon(story))');
    expect(prepared.initialArgs).toEqual({ size: 'm' });
  });

  test('ignores malformed layers', () => {
    expect(composeProjectAnnotations([null, 3, { decorators: 'nope' }]).decorators).toEqual([]);
  });

  test('setProjectAnnotations accepts a list', () => {
    setProjectAnnotations([{ args: { a: 1 } }, { args: { b: 2 } }]);
    const story = composeStory({ render: () => null }, { title: 'T' });
    expect(story.args).toEqual({ a: 1, b: 2 });
    setProjectAnnotations({});
  });
});

describe('links', () => {
  const entry = (
    title: string,
    name: string,
    exportName: string,
    type: IndexEntry['type'] = 'story',
  ): IndexEntry => ({
    id: `${title}--${exportName}`.toLowerCase().replaceAll('/', '-'),
    title,
    name,
    exportName,
    importPath: './x.stories.ts',
    type,
    tags: [],
  });
  const entries = [
    entry('Inputs/Button', 'Docs', 'docs', 'docs'),
    entry('Inputs/Button', 'Large Button', 'LargeButton'),
    entry('Inputs/Button', 'Small', 'Small'),
  ];

  test('by name, export name or sanitized name', () => {
    ['Large Button', 'LargeButton', 'large-button'].forEach((name) => {
      expect(resolveStoryId(entries, { title: 'Inputs/Button', name })).toBe(
        'inputs-button--largebutton',
      );
    });
  });

  test('title only picks the first story, not the docs page', () => {
    expect(resolveStoryId(entries, { title: 'inputs-button' })).toBe('inputs-button--largebutton');
  });

  test('storyId passes through; unknown targets resolve to undefined', () => {
    expect(resolveStoryId(entries, { storyId: 'a--b' })).toBe('a--b');
    expect(resolveStoryId(entries, { title: 'Nope', name: 'X' })).toBeUndefined();
  });
});

describe('pseudo-states selector rewriting', () => {
  test('adds a class variant and a root variant', () => {
    expect(rewriteSelector('.btn:hover')).toBe('.btn.pseudo-hover, .pseudo-hover-all .btn');
  });

  test('focus-visible is not mistaken for focus', () => {
    expect(statesIn('a:focus-visible, b:focus')).toEqual(['focus-visible', 'focus']);
    expect(rewriteSelector('a:focus-visible')).toBe(
      'a.pseudo-focus-visible, .pseudo-focus-visible-all a',
    );
  });

  test('handles lists, combined states and other pseudo-classes', () => {
    expect(rewriteSelector('.a, .b:hover:not(:disabled)')).toBe(
      '.b.pseudo-hover:not(:disabled), .pseudo-hover-all .b:not(:disabled)',
    );
    expect(rewriteSelector('.a:hover:active')).toBe(
      '.a.pseudo-hover.pseudo-active, .pseudo-hover-all.pseudo-active-all .a',
    );
  });

  test('a bare state becomes *, nested & stays in front', () => {
    expect(rewriteSelector(':hover > .icon')).toBe(
      '.pseudo-hover > .icon, .pseudo-hover-all * > .icon',
    );
    expect(rewriteSelector('&:hover')).toBe('&.pseudo-hover, :where(.pseudo-hover-all) &');
    expect(rewriteSelector('nav :hover')).toBe('nav .pseudo-hover, .pseudo-hover-all nav *');
  });

  test('leaves rules without states and negated states alone', () => {
    expect(rewriteSelector('.a, .b::before')).toBeUndefined();
    expect(rewriteSelector('.a:not(:hover)')).toBeUndefined();
    expect(rewriteSelector('.a:hovered')).toBeUndefined();
  });

  test('splits only on top-level commas', () => {
    expect(splitSelectors(':is(.a, .b):hover, [data-x="1,2"]')).toEqual([
      ':is(.a, .b):hover',
      '[data-x="1,2"]',
    ]);
  });
});

describe('themes', () => {
  const names = ['light', 'dark'];

  test('override > global > default > first', () => {
    expect(pickTheme(ctx({ theme: 'dark' }, { themes: { themeOverride: 'light' } }), names)).toBe(
      'light',
    );
    expect(pickTheme(ctx({ theme: 'dark' }), names, 'light')).toBe('dark');
    expect(pickTheme(ctx({ theme: 'nope' }), names, 'dark')).toBe('dark');
    expect(pickTheme(ctx({}), names)).toBe('light');
  });

  test('withTheme applies the picked theme, or skips when disabled', () => {
    const deco = withTheme({
      themes: { light: '#fff', dark: '#000' },
      defaultTheme: 'dark',
      apply: (Story, theme, name) => `${name}:${theme}:${String(Story())}`,
    });
    const Story = () => 'story';
    expect(deco(Story, ctx({}))).toBe('dark:#000:story');
    expect(deco(Story, ctx({}, { themes: { disable: true } }))).toBe('story');
  });
});

describe('design parameters', () => {
  test('figspec: token kept, Figma URL parsed into an images request', () => {
    const url = 'https://www.figma.com/design/AbC123/My-file?node-id=12-34&t=x';
    expect(designsOf({ design: { type: 'figspec', url, accessToken: 'tok' } })).toEqual([
      { type: 'figspec', url, name: undefined, accessToken: 'tok' },
    ]);
    // the token is only read for figspec
    expect(designsOf({ design: { type: 'figma', url, accessToken: 'tok' } })[0]).not.toHaveProperty(
      'accessToken',
    );
    const target = figmaTarget(url);
    expect(target).toEqual({ fileKey: 'AbC123', nodeId: '12:34' });
    expect(figmaTarget('https://www.figma.com/file/K/x')).toEqual({
      fileKey: 'K',
      nodeId: undefined,
    });
    // a branch is a file of its own
    expect(figmaTarget('https://www.figma.com/design/K/branch/Br/x?node-id=0-1')).toEqual({
      fileKey: 'Br',
      nodeId: '0:1',
    });
    expect(figmaTarget('https://evil.example/design/K')).toBeUndefined();
    expect(figmaTarget('not a url')).toBeUndefined();
    expect(figmaTarget('https://www.figma.com/community/x')).toBeUndefined();
    expect(target && figmaImagesRequest(target, 'tok')).toEqual({
      url: 'https://api.figma.com/v1/images/AbC123?ids=12%3A34&format=svg',
      headers: { 'X-Figma-Token': 'tok' },
    });
    expect(figmaImagesRequest({ fileKey: 'K', nodeId: undefined }, 'tok')).toBeUndefined();
  });

  test('single, list, disabled and invalid values', () => {
    expect(designsOf({ design: { type: 'figma', url: 'https://figma.com/x' } })).toEqual([
      { type: 'figma', url: 'https://figma.com/x', name: undefined },
    ]);
    expect(
      designsOf({
        design: [{ url: '/a.png', type: 'image', name: 'A' }, { url: 'data:text/html,x' }],
      }),
    ).toEqual([{ type: 'image', url: '/a.png', name: 'A' }]);
    expect(designsOf({ design: { url: 'https://x', disable: true } })).toEqual([]);
    expect(designsOf({})).toEqual([]);
  });
});
