/** What is kept of the canvas for the first paint of the next visit (src/client/manager/canvas/firstCanvas.ts). */
import { afterEach, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom('<div id="app"></div>');

/** They read the page when they are loaded. */
const load = async () => ({
  ...(await import('../../../src/client/manager/state')),
  ...(await import('../../../src/client/manager/ui')),
  ...(await import('../../../src/client/manager/canvas/firstCanvas')),
});
let m: Awaited<ReturnType<typeof load>>;

beforeAll(async () => {
  m = await load();
});

/** The page in the canvas: a story on `body`, with these backgrounds (happy-dom lays nothing out). */
function showPage(body: string, story = ''): void {
  const page = document.implementation.createHTMLDocument();
  // Only a page in the window has computed styles
  const wrap = document.createElement('div');
  wrap.style.backgroundColor = body;
  wrap.innerHTML = '<div id="story"></div>';
  const el = wrap.querySelector<HTMLElement>('#story');
  if (el === null) throw new Error('no story');
  el.style.backgroundColor = story;
  document.body.append(wrap);
  Object.defineProperty(page, 'elementFromPoint', { value: () => el });
  Object.defineProperty(m.iframe, 'contentDocument', { value: page, configurable: true });
}

function hide(): void {
  const hidden = spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
  hidden.mockRestore();
}

const kept = (): unknown => m.store.get('firstCanvas');
/** By entry, the one seen last first. */
const colors = (): string[][] => Object.entries(m.store.get('firstCanvas')?.colors ?? {});

beforeEach(() => {
  m.state.selectedId = 'a--b';
  m.state.viewMode = 'story';
  m.state.page = undefined;
  m.setCanvasLoading(false);
  spyOn(m.canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(300, 40, 724, 448));
});

afterEach(() => {
  localStorage.clear();
});

test('the place, and the background for the entry and for the bare address it was opened with', async () => {
  showPage('', 'rgb(255, 255, 255)');
  m.keepFirstCanvas('a--b');
  expect(kept()).toBeUndefined();
  await Bun.sleep(600); // colors may move until then
  expect(kept()).toEqual({
    look: 'light off-white',
    inset: { top: 40, right: 0, bottom: 280, left: 300 },
    colors: { '/story/a--b': 'rgb(255, 255, 255)', '/': 'rgb(255, 255, 255)' },
  });
});

test('the background around a story without one, and that of the canvas where there is none', () => {
  showPage('rgb(240, 240, 240)');
  m.keepFirstCanvas('a--b');
  hide();
  expect(colors()).toEqual([['/story/a--b', 'rgb(240, 240, 240)']]);
  showPage('');
  m.iframe.style.backgroundColor = 'rgb(237, 240, 245)';
  m.state.selectedId = 'c--d';
  m.keepFirstCanvas('c--d');
  hide();
  m.iframe.style.backgroundColor = '';
  expect(colors()).toEqual([
    ['/story/c--d', 'rgb(237, 240, 245)'],
    ['/story/a--b', 'rgb(240, 240, 240)'],
  ]);
});

test('no color on which the wait could not be read: the entry has none any more', () => {
  showPage('rgb(255, 255, 255)');
  m.keepFirstCanvas('a--b');
  hide();
  showPage('rgb(0, 0, 0)');
  hide();
  expect(kept()).toBeDefined();
  expect(colors()).toEqual([]);
});

test('nothing while another entry is on its way, on a page without a canvas, or before a story is there', () => {
  showPage('rgb(255, 255, 255)');
  m.keepFirstCanvas('a--b');
  m.state.selectedId = 'c--d';
  hide();
  m.state.selectedId = 'a--b';
  m.state.page = '/settings/about';
  hide();
  m.state.page = undefined;
  m.setCanvasLoading(true);
  hide();
  m.setCanvasLoading(false);
  spyOn(m.canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 0, 0));
  hide();
  expect(kept()).toBeUndefined();
});
