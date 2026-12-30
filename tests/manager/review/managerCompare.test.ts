/** Comparing a story with the catalog from before a change (`compare` in the config). */
import { beforeAll, expect, test } from 'bun:test';

import { deliver, flush, setupDom, waitFor } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  key,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript({ compare: { url: 'https://before.example/', title: 'main' } }));

let booted: Boot;
const asked: string[] = [];
const layer = (): HTMLElement => $('.soroe-layer');
const bar = (): HTMLElement => $('.soroe-bar');
const frame = (): HTMLIFrameElement | null => layer().querySelector('iframe');
const slider = (): HTMLElement => $('[role="slider"]');
const button = (name: string): HTMLElement => {
  const found = $$('button, .soroe-toggle-segment').find(
    (b) => (b.getAttribute('aria-label') ?? b.textContent) === name,
  );
  if (found === undefined) throw new Error(`no button ${name}`);
  return found;
};
const position = (): string | null => slider().getAttribute('aria-valuenow');
const press = async (k: string, init: KeyboardEventInit = {}): Promise<void> => {
  key(k, init, slider());
  await flush();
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

beforeAll(async () => {
  Element.prototype.setPointerCapture = () => undefined;
  booted = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary'), entry('Button', 'New'), entry('Card', 'Basic')],
    fetchOther: (url) => {
      if (!url.startsWith('https://before.example/')) return undefined;
      asked.push(url);
      const old = [entry('Button', 'Primary'), entry('Card', 'Basic')];
      return Response.json({ v: 5, entries: Object.fromEntries(old.map((e) => [e.id, e])) });
    },
  });
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
  prepared('button--primary', 'Save');
});

test('does not touch the other catalog until asked', () => {
  expect(asked).toEqual([]);
  expect(bar().hidden).toBe(true);
  expect(layer().hidden).toBe(true);
});

test('the toolbar button shows the same story of the other catalog under a slider', async () => {
  button('Compare before and after').click();
  await waitFor(() => frame() !== null);
  expect(asked).toEqual(['https://before.example/index.json']);
  expect(frame()?.src).toBe('https://before.example/iframe.html?id=button--primary&viewMode=story');
  expect(frame()?.title).toBe('main: Story preview');
  expect(location.search).toContain('compare=slider');
  expect(position()).toBe('50');
});

test('the slider moves with the keyboard and stops at the edges', async () => {
  await press('ArrowRight');
  expect(position()).toBe('52');
  await press('ArrowLeft', { shiftKey: true });
  expect(position()).toBe('42');
  await press('End');
  await press('ArrowUp');
  expect(position()).toBe('100');
  await press('Home');
  await press('PageDown');
  expect(position()).toBe('0');
  await press('ArrowRight', { ctrlKey: true }); // not the slider's
  expect(position()).toBe('0');
});

/** The choice of the bar that is marked. */
const chosen = (): string | undefined =>
  $$('.soroe-bar label').find((l) => l.querySelector('input')?.checked === true)?.textContent;

test('each version can be shown alone, and the bar says which one is', async () => {
  expect(chosen()).toBe('After'); // the slider is at its left end
  button('Before').click();
  await flush();
  expect(position()).toBe('100');
  expect(chosen()).toBe('Before');
  expect(bar().textContent).not.toContain('main'); // no names over the sides: there is one
  button('Slider').click();
  await flush();
  expect(position()).toBe('50');
  expect(chosen()).toBe('Slider');
  expect(bar().textContent).toContain('main');
});

test('dragging the line moves it', async () => {
  const area = layer().parentElement;
  if (area === null) throw new Error('no canvas');
  area.getBoundingClientRect = () => new DOMRect(100, 0, 200, 100);
  const pointer = (type: string, clientX: number, init: PointerEventInit = {}): void => {
    slider().dispatchEvent(
      new PointerEvent(type, { pointerId: 1, clientX, bubbles: true, cancelable: true, ...init }),
    );
  };
  pointer('pointerdown', 200, { button: 2 });
  pointer('pointermove', 150);
  await flush();
  expect(position()).toBe('50');
  pointer('pointerdown', 200);
  pointer('pointermove', 150);
  await flush();
  expect(position()).toBe('25');
  pointer('pointermove', 900);
  pointer('pointerup', 900);
  pointer('pointermove', 150);
  await flush();
  expect(position()).toBe('100');
});

test('changed args reach the other version once they settle', async () => {
  deliver(
    { type: 'argsUpdated', id: 'button--primary', args: { label: 'Pay' } },
    booted.preview.win,
  );
  expect(frame()?.src).not.toContain('Pay');
  await waitFor(() => frame()?.src.includes('args=label:Pay') === true);
});

test('side by side draws both at half the size, and the difference at full size', async () => {
  const canvas = $('#storybook-preview-iframe');
  button('Side by side').click();
  await flush();
  expect($$('[role="slider"]')).toEqual([]);
  [canvas, frame()].forEach((f) => {
    expect(f?.style.width).toBe('100%');
    expect(f?.style.height).toBe('200%');
    expect(f?.style.transform).toBe('scale(0.5)');
  });
  expect(location.search).toContain('compare=side');
  button('Difference').click();
  await flush();
  expect(canvas.style.transform).toBe('');
  expect(layer().classList.contains('is-diff')).toBe(true);
  expect(bar().textContent).toContain('A small shift lights up everything after it.');
});

test('says so when the other catalog has no such story', async () => {
  booted.api.selectStory('button--new');
  await flush();
  expect(bar().textContent).toBe('This story is not in “main”: it is new, or was renamed.');
  expect(layer().hidden).toBe(true);
  booted.api.selectStory('card--basic');
  await flush();
  expect(frame()?.src).toContain('id=card--basic');
});

test('the scroll position goes from one version to the other', async () => {
  booted.preview.posted.length = 0;
  const ev = (data: unknown, source: unknown): MessageEvent =>
    new MessageEvent('message', {
      data,
      origin: 'https://before.example',
      source: source as MessageEventSource,
    });
  globalThis.dispatchEvent(ev({ soroeScroll: { x: 0, y: 120 } }, booted.preview.win));
  globalThis.dispatchEvent(ev({ soroeScroll: { x: 0, y: 5 } }, globalThis.window)); // not a frame
  globalThis.dispatchEvent(ev({ soroeScroll: { x: 'a' } }, booted.preview.win));
  await flush();
  expect(booted.preview.posted).toEqual([{ soroeScroll: { x: 0, y: 120 } }]);
});

test('a frame that loads, also again, starts at the shared scroll position', () => {
  [$('#storybook-preview-iframe'), frame()].forEach((f) => {
    booted.preview.posted.length = 0;
    f?.dispatchEvent(new Event('load'));
    expect(booted.preview.posted).toEqual([{ soroeScroll: { x: 0, y: 120 } }]);
  });
});

test('the button ends the comparison, and the next one opens the last view', async () => {
  button('Compare before and after').click();
  await flush();
  expect(bar().hidden).toBe(true);
  expect(frame()).toBeNull();
  expect(location.search).not.toContain('compare');
  button('Compare before and after').click();
  await flush();
  expect(location.search).toContain('compare=diff');
});
