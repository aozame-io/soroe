/**
 * Comparing with a catalog on this origin (`compare` in the config): its frame is told what to show,
 * as the canvas is, and starts to load when the button is reached.
 */
import { beforeAll, expect, test } from 'bun:test';

import { deliver, flush, setupDom, waitFor } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript({ compare: { url: '/before', title: 'main' } }));

let booted: Boot;
const layer = (): HTMLElement => $('.soroe-layer');
const bar = (): HTMLElement => $('.soroe-bar');
const frame = (): HTMLIFrameElement | null => layer().querySelector('iframe');
const button = (label: string): HTMLElement => {
  const found = $$('button').find((b) => b.getAttribute('aria-label')?.startsWith(label) === true);
  if (found === undefined) throw new Error(`no button ${label}`);
  return found;
};
const compareButton = (): HTMLElement => button('Compare before and after');
/** What the frames were sent since `clear` (in these tests both have the same stand-in window). */
const sent = (type: string): Record<string, unknown>[] =>
  booted.preview.posted.filter(
    (m): m is Record<string, unknown> =>
      typeof m === 'object' && m !== null && 'type' in m && m.type === type,
  );
const clear = (): void => {
  booted.preview.posted.length = 0;
};
const prepared = (id: string, label: string): void => {
  deliver(
    {
      type: 'storyPrepared',
      id,
      args: { label },
      initialArgs: { label: 'Save' },
      argTypes: {},
      parameters: {},
      storyGlobals: {},
    },
    booted.preview.win,
  );
};
const ready = (): void => {
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
};

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [
      entry('Button', 'Primary'),
      entry('Button', 'New'),
      entry('Button', 'Docs', { type: 'docs' }),
      entry('New', 'Docs', { type: 'docs' }),
      entry('Card', 'Basic'),
    ],
    fetchOther: (url) => {
      if (!url.includes('/before/')) return undefined;
      const old = [
        entry('Button', 'Primary'),
        entry('Button', 'Docs', { type: 'docs' }),
        entry('Card', 'Basic'),
      ];
      return Response.json({ v: 5, entries: Object.fromEntries(old.map((e) => [e.id, e])) });
    },
  });
  ready();
  prepared('button--primary', 'Save');
});

test('reaching the button loads the other version ahead, unseen', async () => {
  expect(frame()).toBeNull();
  compareButton().dispatchEvent(new Event('pointerover', { bubbles: true }));
  await waitFor(() => frame() !== null);
  expect(frame()?.src).toContain('/before/iframe.html?id=button--primary&viewMode=story');
  expect(layer().hidden).toBe(false);
  expect(layer().classList.contains('is-unseen')).toBe(true);
  expect(bar().hidden).toBe(true);
  expect(location.search).not.toContain('compare');
});

test('the button then shows the frame that has loaded', async () => {
  const loaded = frame();
  compareButton().click();
  await flush();
  expect(frame()).toBe(loaded);
  expect(layer().classList.contains('is-unseen')).toBe(false);
  expect(bar().hidden).toBe(false);
});

test('before its page listens, another story loads the frame again', async () => {
  booted.api.selectStory('card--basic');
  await flush();
  expect(frame()?.src).toContain('id=card--basic');
  prepared('card--basic', 'Save');
});

test('once it listens, it is told the story and keeps its page', async () => {
  const loaded = frame();
  const src = loaded?.src;
  ready(); // the stand-in is the window of both frames
  await flush();
  clear();
  booted.api.selectStory('button--primary');
  await flush();
  expect(frame()).toBe(loaded);
  expect(frame()?.src).toBe(src);
  // the canvas and the other version
  expect(sent('selectStory').map((m) => m['id'])).toEqual(['button--primary', 'button--primary']);
  prepared('button--primary', 'Save');
});

test('changed args reach it at once, and args that are the story’s own again are reset', async () => {
  clear();
  deliver(
    { type: 'argsUpdated', id: 'button--primary', args: { label: 'Pay' } },
    booted.preview.win,
  );
  await flush();
  expect(sent('updateArgs').map((m) => m['args'])).toEqual([{ label: 'Pay' }]);
  clear();
  deliver(
    { type: 'argsUpdated', id: 'button--primary', args: { label: 'Save' } },
    booted.preview.win,
  );
  await flush();
  expect(sent('resetArgs').map((m) => m['keys'])).toEqual([['label']]);
  expect(sent('updateArgs')).toEqual([]);
});

test('changed globals reach it too', async () => {
  clear();
  booted.api.updateGlobals({ theme: 'dark' });
  await flush();
  // the canvas gets what changed, and so does the other version
  expect(sent('setGlobals').map((m) => m['globals'])).toEqual([
    { theme: 'dark' },
    { theme: 'dark' },
  ]);
});

test('closing the comparison unloads the other version, also one that was loaded ahead', async () => {
  compareButton().click();
  await flush();
  expect(frame()).toBeNull();
  compareButton().dispatchEvent(new Event('focusin', { bubbles: true }));
  await flush();
  expect(frame()).not.toBeNull();
  booted.api.selectStory('card--basic');
  await flush();
  expect(frame()).toBeNull();
});

test('a story with a play function waits while it is loaded ahead, and plays once it is shown', async () => {
  prepared('card--basic', 'Save');
  deliver(
    { type: 'playStatus', id: 'card--basic', status: 'passed', steps: [] },
    booted.preview.win,
  );
  compareButton().dispatchEvent(new Event('pointerover', { bubbles: true }));
  await flush();
  const loaded = frame();
  // typing in a frame nobody sees would take the focus from the canvas
  expect(loaded?.src).toContain('id=card--basic&viewMode=story');
  expect(loaded?.src).toEndWith('&embed=true');
  ready();
  await flush();
  clear();
  compareButton().click();
  await flush();
  expect(frame()).toBe(loaded);
  const told = sent('selectStory').at(-1);
  expect(told?.['id']).toBe('card--basic');
  expect(told?.['autoplay']).toBeUndefined();
});

test('a docs page is compared as it looks, in the language and colors of this UI', async () => {
  if (!location.search.includes('compare=')) compareButton().click();
  await flush();
  ready();
  clear();
  booted.api.selectStory('button--docs');
  await flush();
  expect($$('.soroe-bar input')).toHaveLength(5);
  const [canvas, other] = sent('selectStory');
  expect(other).toMatchObject({ id: 'button--docs', viewMode: 'docs' });
  ['locale', 'colorMode', 'colorShade'].forEach((of) => {
    expect(other?.[of]).toBe(canvas?.[of]);
    expect(other?.[of]).toBeDefined();
  });
  expect(compareButton().getAttribute('aria-pressed')).toBe('true');
});

test('a docs page that the other catalog does not have says so', async () => {
  booted.api.selectStory('new--docs');
  await flush();
  expect(bar().textContent).toBe('This page is not in “main”: it is new, or was renamed.');
});
