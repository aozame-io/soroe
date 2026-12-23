/** The design addon with frames saved by `soroe figma pull`: shown and laid over without a token (happy-dom). */
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';

import { OVERLAY } from '../../src/addons/design/shared';
import type { ManagerContext, visiblePanels } from '../../src/client/manager/registry';
import type { API } from '../../src/manager';
import { ORIGIN, setupDom, waitFor } from '../dom';

setupDom('<div id="app"></div>');

const FRAME = 'https://www.figma.com/design/KeyA/Buttons?node-id=1-2';
const sent: unknown[] = [];
const asked: { url: string; token: string | null }[] = [];
let saved: unknown;
let parameters: Record<string, unknown> = {};
let panels: typeof visiblePanels;
let forget: () => void;
const realFetch = globalThis.fetch;

const emit = (event: string, overlay: unknown): void => {
  expect(event).toBe(OVERLAY);
  sent.push(overlay);
};

beforeAll(async () => {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = input instanceof Request ? input.url : String(input);
      asked.push({ url, token: new Headers(init?.headers).get('x-figma-token') });
      if (url.startsWith('https://api.figma.com/'))
        return Response.json({ images: { '1:2': 'https://files.example/now.svg' } });
      return saved === undefined
        ? new Response('Not found', { status: 404 })
        : Response.json(saved);
    },
    { preconnect: realFetch.preconnect },
  );
  ({ visiblePanels: panels } = await import('../../src/client/manager/registry'));
  ({ forgetSavedFrames: forget } = await import('../../src/addons/design/saved'));
  const { loadAddons } = await import('../../src/client/manager/storybookApi');
  await import('../../src/addons/design/manager');
  loadAddons({
    getCurrentParameter: (key: string) => parameters[key],
    on: () => undefined,
    emit,
    getChannel: () => ({ emit }),
  } as unknown as API);
});
afterAll(() => {
  globalThis.fetch = realFetch;
});
beforeEach(() => {
  panel({ type: 'link', url: '/other' });
  forget();
  saved = { frames: { 'KeyA/1-2.svg': { pulledAt: '2026-12-23T10:00:00.000Z' } } };
  sent.length = 0;
  asked.length = 0;
});

function panel(design: unknown): HTMLElement {
  parameters = { design };
  const ctx = { storyId: 'a--b', viewMode: 'story', parameters } as unknown as ManagerContext;
  const el = panels(ctx)
    .find((p) => p.id === 'storybook/design/panel')
    ?.render(ctx, document.createElement('div'));
  if (!(el instanceof HTMLElement)) throw new Error('no panel');
  return el;
}

const toggle = (el: HTMLElement): HTMLInputElement | undefined =>
  [...el.querySelectorAll('input')].find(
    (input) => input.closest('label')?.textContent === 'Lay over the story',
  );
function press(el: HTMLElement): void {
  const box = toggle(el);
  if (box === undefined) throw new Error('no switch');
  box.checked = true;
  box.dispatchEvent(new Event('change'));
}
const src = `${ORIGIN}/soroe-figma/KeyA/1-2.svg`;

test('figspec without a token shows the saved frame, lays it over, and asks Figma nothing', async () => {
  const el = panel({ type: 'figspec', url: FRAME, name: 'Spec' });
  await waitFor(() => el.querySelector('img') !== null);
  expect(el.querySelector('img')?.src).toBe(src);
  expect(el.textContent).toContain('Saved from Figma on');
  press(el);
  expect(sent).toEqual([{ src, scale: 1, opacity: 0.5, difference: false, x: 0, y: 0 }]);
  expect(asked.map((a) => a.url)).toEqual(['./soroe-figma/frames.json']);
});

test("a figma embed gets the switch when its frame is saved, and keeps Figma's embed", async () => {
  const el = panel({ type: 'figma', url: FRAME });
  expect(el.querySelector('iframe')?.src).toContain('https://www.figma.com/embed?');
  await waitFor(() => toggle(el) !== undefined);
  expect(el.querySelector('img')).toBeNull();
  press(el);
  expect(sent.at(-1)).toMatchObject({ src });
});

test('the list is read once for all designs', async () => {
  const el = panel([
    { type: 'figma', url: FRAME },
    { type: 'figspec', url: FRAME },
    { type: 'figma', url: 'https://www.figma.com/design/KeyA/Buttons?node-id=7-7' },
  ]);
  await waitFor(() => el.querySelector('img') !== null);
  expect(asked.map((a) => a.url)).toEqual(['./soroe-figma/frames.json']);
  // the third frame is not saved: no switch for it
  expect([...el.querySelectorAll('section')].map((s) => toggle(s) !== undefined)).toEqual([
    true,
    true,
    false,
  ]);
});

test('nothing saved: an embed stays as it was, a figspec says what it needs', async () => {
  saved = undefined;
  const el = panel([
    { type: 'figma', url: FRAME },
    { type: 'figspec', url: FRAME },
    { type: 'figma', url: 'https://www.figma.com/design/KeyA/Buttons' },
  ]);
  await waitFor(() => el.textContent.includes('soroe figma pull'));
  expect(toggle(el)).toBeUndefined();
  expect(el.querySelectorAll('iframe')).toHaveLength(2);
  expect(asked.map((a) => a.url)).toEqual(['./soroe-figma/frames.json']);
});

test('a catalog without Figma frames in its stories never asks for the list', async () => {
  const el = panel([
    { type: 'image', url: '/spec.png' },
    { type: 'iframe', url: '/page' },
    { type: 'figma', url: 'https://www.figma.com/design/KeyA/Buttons' },
  ]);
  await Bun.sleep(5);
  expect(el.querySelectorAll('img')).toHaveLength(1);
  expect(asked).toEqual([]);
});

test('figspec with an accessToken asks Figma as before, not the saved list', async () => {
  const el = panel({ type: 'figspec', url: FRAME, accessToken: 'tok' });
  await waitFor(() => el.querySelector('img') !== null);
  expect(el.querySelector('img')?.src).toBe('https://files.example/now.svg');
  expect(asked).toEqual([
    { url: 'https://api.figma.com/v1/images/KeyA?ids=1%3A2&format=svg', token: 'tok' },
  ]);
});
