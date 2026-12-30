/** What the catalog's pages read from messages, storage and addresses: right data stays as it is, the rest is left out. */
import { afterEach, describe, expect, test } from 'bun:test';

import {
  listenToManager,
  listenToPreview,
  type ToManager,
  type ToPreview,
} from '../../src/shared/channel/channel';
import { readStore, STORAGE_KEY } from '../../src/ui/addons/darkMode/shared';
import { readNotes } from '../../src/ui/addons/pinNotes/notes';
import { readScroll } from '../../src/ui/common/scroll';
import { managerQuery, previewQuery } from '../../src/ui/common/urlQuery';
import { store } from '../../src/ui/manager/store';
import { ORIGIN, setupDom } from '../support/dom';

setupDom();

afterEach(() => {
  localStorage.clear();
});

const id = 'button--primary';
const args = { label: 'a', nested: { list: [1, null, new Date(0)] }, gone: undefined };
const violation = {
  id: 'color-contrast',
  impact: 'serious',
  help: 'h',
  helpUrl: 'https://example.com',
  nodes: [{ target: '#a', html: '<b>' }],
};

const TO_PREVIEW: ToPreview[] = [
  { type: 'selectStory', id, viewMode: 'docs' },
  {
    type: 'selectStory',
    id,
    viewMode: 'story',
    given: args,
    args,
    urlArgs: args,
    autoplay: false,
    globals: { theme: 'x' },
    locale: 'zh-CN',
    colorMode: 'dark',
    colorShade: 'white',
    reveal: { id, words: ['one'], under: '' },
  },
  { type: 'updateArgs', args },
  { type: 'resetArgs' },
  { type: 'resetArgs', keys: ['label'] },
  { type: 'setGlobals', globals: args },
  { type: 'setColorMode', mode: 'light', shade: 'off-white' },
  { type: 'rerun', autoplay: true },
  { type: 'indexChanged' },
  { type: 'playControl', action: 'goto', index: 3 },
  { type: 'setA11y', enabled: false },
  { type: 'addonEvent', event: 'my/event', args: [1, args] },
];

const TO_MANAGER: ToManager[] = [
  {
    type: 'previewReady',
    globalTypes: { theme: { toolbar: { items: ['a'] } } },
    initialGlobals: args,
    locales: { en: 'English' },
    parameters: { darkMode: { light: { brandTitle: 'Acme' } } },
  },
  { type: 'previewFailed', message: 'no' },
  { type: 'storiesUpdated' },
  {
    type: 'storyPrepared',
    id,
    args,
    initialArgs: args,
    argTypes: { label: { control: 'text', options: [1] } },
    parameters: { a: /b/u },
    storyGlobals: {},
    source: { code: '<b />', language: 'tsx' },
  },
  { type: 'storyRendered', id, ms: 1.5 },
  { type: 'storyError', id, message: 'no', stack: 'at x' },
  { type: 'docsRendered', id, ms: 0, parameters: {} },
  { type: 'action', id, name: 'onClick', args: [args], time: 1, limit: 5, keep: true },
  {
    type: 'playStatus',
    id,
    status: 'paused',
    steps: [{ label: 'click', status: 'pending', depth: 1, ms: 2, error: 'e' }],
    error: 'no',
  },
  { type: 'argsUpdated', id, args, argTypes: { label: {} } },
  { type: 'navigate', id },
  { type: 'shortcut', key: ' ', code: 'Space', shift: false, alt: true, meta: false },
  {
    type: 'a11yResults',
    id,
    mode: 'todo',
    violations: [violation],
    passes: [],
    incomplete: [violation],
  },
  { type: 'addonEvent', event: 'my/event', args: [] },
];

/** What `listen` hears of messages from the page's own origin. */
function heard<T>(listen: (handler: (msg: T) => void) => () => void, sent: object[]): T[] {
  const got: T[] = [];
  const stop = listen((msg) => {
    got.push(msg);
  });
  sent.forEach((msg) => {
    globalThis.dispatchEvent(
      new MessageEvent('message', { data: { soroe: true, ...msg }, origin: ORIGIN }),
    );
  });
  stop();
  return got;
}

describe('channel', () => {
  test('every message arrives as it was sent', () => {
    expect(heard(listenToManager, TO_PREVIEW)).toEqual(TO_PREVIEW);
    expect(heard(listenToPreview, TO_MANAGER)).toEqual(TO_MANAGER);
  });

  test('messages that name nothing, or are of the other side, are left out', () => {
    const wrong = [{ type: 'storyRendered', ms: 1 }, { type: 'navigate', id: '' }, { type: 'x' }];
    expect(heard(listenToPreview, [...wrong, { type: 'rerun' }])).toEqual([]);
  });

  test('a wrong extra does not keep a message from arriving', () => {
    expect(
      heard(listenToPreview, [
        { type: 'storyRendered', id, ms: Number.NaN },
        { type: 'storyError', id, message: 'x'.repeat(30_000) },
        { type: 'action', id, name: 'a', args: [], time: 1, limit: Infinity },
        { type: 'storyPrepared', id, argTypes: { a: null, b: {} }, source: 'no' },
      ]),
    ).toMatchObject([
      { ms: 0 },
      { message: `${'x'.repeat(19_999)}…` },
      { limit: 1e9 },
      { args: {}, argTypes: { b: {} }, source: undefined },
    ]);
  });
});

describe('storage', () => {
  test('a preference that does not fit counts as unset', () => {
    const wrong = {
      navSize: '"wide"',
      panelH: '"calc(1px)"',
      panelPosition: '"left"',
      sidebarOpen: '1',
      locale: '"xx"',
      recentlyOpened: '{}',
    };
    Object.entries(wrong).forEach(([key, value]) => {
      localStorage.setItem(`soroe:${key}`, value);
    });
    expect([
      store.get('navSize'),
      store.get('panelH'),
      store.get('panelPosition'),
      store.get('sidebarOpen'),
      store.get('locale'),
      store.get('recentlyOpened'),
    ]).toEqual([undefined, undefined, undefined, undefined, undefined, []]);
  });

  test('of a list, only the items that fit are kept', () => {
    localStorage.setItem('soroe:recentlyOpened', '["a--b", 1, "c--d"]');
    // Without one of its keys a shortcut would be another one: it goes as a whole
    localStorage.setItem('soroe:shortcuts', '{"search": ["meta", 1], "remount": ["R"]}');
    expect(store.get('recentlyOpened')).toEqual(['a--b', 'c--d'] as never);
    expect(store.get('shortcuts')).toEqual({ remount: ['R'] } as never);
  });

  test('one broken note does not take the others with it', () => {
    const note = {
      selector: '#a',
      name: 'button',
      text: '',
      storyId: id,
      story: 'Button / Primary',
      importPath: './a.stories.ts',
      url: 'http://x/',
      note: '',
      width: 1,
      height: 2.5,
    };
    localStorage.setItem(
      'soroe:pinNotes:/',
      JSON.stringify([note, { ...note, width: 'x' }, { ...note, note: 'long '.repeat(500) }]),
    );
    expect(readNotes()).toEqual([note, { ...note, note: 'long '.repeat(500) }] as never);
  });

  test('dark mode: a field that does not fit is left out, and the choice stays', () => {
    localStorage.setItem(STORAGE_KEY, '{"current":"dark","canvas":"blue","darkClass":["a","b"]}');
    expect(readStore()).toEqual({ current: 'dark', darkClass: ['a', 'b'] });
    localStorage.setItem(STORAGE_KEY, '[1]');
    expect(readStore()).toEqual({});
  });
});

describe('addresses', () => {
  test('a parameter that does not fit counts as missing, and the others stay', () => {
    expect(previewQuery(`?id=${'x'.repeat(1001)}&viewMode=x&args=a:1`)).toEqual({
      args: 'a:1',
    } as never);
    expect(managerQuery('?path=/story/a--b&compare=x&tags=&nav=0&panel=false')).toEqual({
      path: '/story/a--b',
      tags: '',
      nav: false,
      panel: false,
    } as never);
  });

  test('of a parameter that is there twice, the first one counts', () => {
    expect(previewQuery('?id=a--b&id=c--d').id).toBe('a--b' as never);
  });
});

test('a scroll position is two numbers, or null to stop', () => {
  const of = (soroeScroll: unknown): unknown => readScroll({ soroeScroll });
  expect(of({ x: -3, y: 4.5 })).toEqual({ x: -3, y: 4.5 });
  expect(of(null)).toBeNull();
  expect([of({ x: 1 }), of({ x: 1, y: Number.NaN }), readScroll('x')]).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});
