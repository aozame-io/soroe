/** Pseudo states in the canvas: which elements are forced, for how long, and what the styles become. */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { PreviewApi } from '../../src/previewApi';
import type { StoryContext } from '../../src/shared/types';
import { flush, setupDom } from '../support/dom';

setupDom();

type Hook = (ctx: StoryContext) => unknown;
const hooks: { rendered?: Hook; cleanup?: () => unknown } = {};
let decorate: (ctx: StoryContext) => unknown;

beforeAll(async () => {
  const { default: addon } = await import('../../src/ui/addons/pseudoStates/preview');
  addon.setup?.({
    onStoryRendered: (fn: Hook) => {
      hooks.rendered = fn;
    },
    onStoryCleanup: (fn: () => unknown) => {
      hooks.cleanup = fn;
    },
  } as unknown as PreviewApi);
  const [decorator] = addon.decorators ?? [];
  if (decorator === undefined) throw new Error('no decorator');
  decorate = (ctx) => Reflect.apply(decorator, undefined, [() => 'story', ctx]);
});
afterEach(() => {
  hooks.cleanup?.();
  document.head.replaceChildren();
  document.body.replaceChildren();
});

const HTML =
  '<div id="root"><button id="a">A</button><button id="b">B</button></div><p id="out">x</p>';
function context(
  pseudo: unknown,
  more: { globals?: unknown; viewMode?: string } = {},
): StoryContext {
  if (document.querySelector('#root') === null) document.body.innerHTML = HTML;
  return {
    parameters: { pseudo },
    globals: { pseudo: more.globals },
    viewMode: more.viewMode ?? 'story',
    canvasElement: document.querySelector('#root'),
  } as unknown as StoryContext;
}
const classes = (id: string): string => document.querySelector(`#${id}`)?.className ?? 'missing';
const css = (): string =>
  [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join('\n');
const count = (text: string, part: string): number => text.split(part).length - 1;

test('a selector, a list of them, or everything; other values force nothing', () => {
  hooks.rendered?.(context({ hover: '#a', focus: ['#a', '#b', 3], active: true, visited: 1 }));
  expect(classes('a').split(' ').toSorted()).toEqual(['pseudo-focus', 'pseudo-hover']);
  expect(classes('b')).toBe('pseudo-focus');
  expect(classes('root')).toBe('pseudo-active-all');
  hooks.cleanup?.();
  expect([classes('root'), classes('a'), classes('b')]).toEqual(['', '', '']);
});

test('the toolbar forces it for the whole story, over the parameter', () => {
  hooks.rendered?.(context({ hover: '#a' }, { globals: { hover: true, focus: false } }));
  expect(classes('root')).toBe('pseudo-hover-all');
  expect(classes('a')).toBe('');
});

test('rootSelector says where; one that finds nothing leaves the story’s own root', () => {
  hooks.rendered?.(context({ hover: true, rootSelector: '#out' }));
  expect([classes('out'), classes('root')]).toEqual(['pseudo-hover-all', '']);
  hooks.rendered?.(context({ hover: true, rootSelector: '#nothing' }));
  expect([classes('out'), classes('root')]).toEqual(['', 'pseudo-hover-all']);
});

test('elements drawn later get it too, however deep, until the story goes', async () => {
  hooks.rendered?.(context({ hover: 'button' }));
  const inner = document.createElement('div');
  document.querySelector('#root')?.append(inner);
  await flush();
  inner.innerHTML = '<button id="late">late</button>';
  await flush();
  expect(classes('late')).toBe('pseudo-hover');
  hooks.cleanup?.();
  inner.innerHTML = '<button id="later">later</button>';
  await flush();
  expect(classes('later')).toBe('');
});

test('styles: each rule is copied once, also in @media', () => {
  document.head.innerHTML = `<style>
    .first:hover { color: red }
    .plain { color: blue }
    @media (min-width: 1px) { .media:hover { color: green } }
    .last:hover { color: teal }
  </style>`;
  hooks.rendered?.(context({ hover: true }));
  const once = css();
  ['first', 'media', 'last'].forEach((name) => {
    expect(count(once, `.${name}.pseudo-hover`), name).toBe(1);
  });
  expect(count(once, '.plain')).toBe(1);
  // In its place: a copy at the end would win over rules that follow the original
  expect(once.indexOf('.first.pseudo-hover')).toBeLessThan(once.indexOf('.plain'));
  hooks.rendered?.(context({ hover: true }));
  expect(css()).toBe(once);
  // A sheet that comes later is done with the next story
  const style = document.createElement('style');
  style.textContent = '.new:focus { color: red }';
  document.head.append(style);
  hooks.rendered?.(context({ focus: true }));
  expect(count(css(), '.new.pseudo-focus')).toBe(1);
});

test('without any state the styles stay as they are', () => {
  document.head.innerHTML = '<style>.x:hover { color: red }</style>';
  hooks.rendered?.(context(undefined));
  hooks.rendered?.(context({}));
  expect(css()).not.toContain('pseudo-');
});

test('on docs pages the decorator does it, on its own canvas; on a story it waits for the render', () => {
  expect(decorate(context({ hover: true }))).toBe('story');
  expect(classes('root')).toBe('');
  expect(decorate(context({ hover: true }, { viewMode: 'docs' }))).toBe('story');
  expect(classes('root')).toBe('pseudo-hover-all');
  decorate(context({ focus: true }, { viewMode: 'docs' }));
  expect(classes('root')).toBe('pseudo-focus-all');
  decorate(context({}, { viewMode: 'docs' }));
  expect(classes('root')).toBe('');
});
