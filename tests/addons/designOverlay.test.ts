/** The design addon: laying the image of a design over the story, in the panel and the preview (happy-dom). */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import { OVERLAY, type Overlay, READY } from '../../src/addons/design/shared';
import type { ManagerContext, visiblePanels } from '../../src/client/manager/registry';
import type { API } from '../../src/manager';
import type { PreviewApi } from '../../src/previewApi';
import { setupDom, waitFor } from '../dom';

setupDom('<div id="app"></div><div id="storybook-root"><p id="component">Text</p></div>');

type Listener = (value?: unknown) => void;
let sent: unknown[] = [];
let parameters: Record<string, unknown> = {};
let ready: Listener | undefined;
let show: ((overlay?: Overlay) => void) | undefined;
let rendered: Listener | undefined;
let cleanup: Listener | undefined;
const previewSent: unknown[] = [];
let panels: typeof visiblePanels;

const IMAGE = { type: 'image', url: '/spec.png', name: 'Spec' };
const emit = (event: string, overlay: unknown): void => {
  expect(event).toBe(OVERLAY);
  sent.push(overlay);
};
const api = {
  getCurrentParameter: (key: string) => parameters[key],
  on: (event: string, fn: Listener) => {
    if (event === READY) ready = fn;
  },
  emit,
  getChannel: () => ({ emit }),
} as unknown as API;

beforeAll(async () => {
  ({ visiblePanels: panels } = await import('../../src/client/manager/registry'));
  const { loadAddons } = await import('../../src/client/manager/storybookApi');
  await import('../../src/addons/design/manager');
  loadAddons(api);
  const { default: addon } = await import('../../src/addons/design/preview');
  addon.setup?.({
    on: (_event: string, fn: Listener) => {
      show = fn;
    },
    emit: (event: string) => {
      previewSent.push(event);
    },
    onStoryRendered: (fn: Listener) => {
      rendered = fn;
    },
    onStoryCleanup: (fn: Listener) => {
      cleanup = fn;
    },
  } as unknown as PreviewApi);
});

beforeEach(() => {
  localStorage.clear();
  // Other designs in between: every test starts with fresh controls
  panel({ type: 'link', url: '/other' });
  parameters = {};
  ready?.();
  sent = [];
});
afterEach(() => cleanup?.());

function panel(design: unknown): HTMLElement {
  parameters = { design };
  const ctx = { storyId: 'a--b', viewMode: 'story', parameters } as unknown as ManagerContext;
  const el = panels(ctx)
    .find((p) => p.id === 'storybook/design/panel')
    ?.render(ctx, document.createElement('div'));
  if (!(el instanceof HTMLElement)) throw new Error('no panel');
  return el;
}

const toggles = (el: HTMLElement): HTMLInputElement[] =>
  [...el.querySelectorAll('input')].filter(
    (input) => input.closest('label')?.textContent === 'Lay over the story',
  );
/** happy-dom changes a box on a click only in the document. */
function press(toggle: HTMLInputElement | undefined): void {
  if (toggle === undefined) throw new Error('no switch');
  toggle.checked = !toggle.checked;
  toggle.dispatchEvent(new Event('change'));
}
const pressed = (el: HTMLElement): boolean[] => toggles(el).map((b) => b.checked);

function change(el: HTMLElement, selector: string, value: string | boolean): void {
  const field = el.querySelector(selector);
  if (field instanceof HTMLSelectElement) field.value = String(value);
  else if (!(field instanceof HTMLInputElement)) throw new Error(`no ${selector}`);
  else if (typeof value === 'boolean') field.checked = value;
  else field.value = value;
  field.dispatchEvent(new Event('input'));
  field.dispatchEvent(new Event('change'));
}

test('the button lays the image over the story, and every setting is sent', () => {
  const el = panel(IMAGE);
  press(toggles(el)[0]);
  const src = new URL('/spec.png', location.href).href;
  const start = { src, scale: 1, opacity: 0.5, difference: false, x: 0, y: 0 };
  expect(sent).toEqual([start]);
  expect(pressed(el)).toEqual([true]);
  change(el, 'input[type=range]', '20');
  expect(sent.at(-1)).toEqual({ ...start, opacity: 0.2 });
  change(el, '[class*=settings] input[type=checkbox]', true);
  expect(sent.at(-1)).toEqual({ ...start, opacity: 1, difference: true });
  change(el, '[class*=settings] input[type=checkbox]', false);
  change(el, 'select', '2');
  change(el, 'input[type=number]', '-4');
  expect(sent.at(-1)).toEqual({ ...start, opacity: 0.2, scale: 2, x: -4 });
  change(el, 'label:last-child input', '');
  expect(sent.at(-1)).toMatchObject({ x: -4, y: 0 });
  press(toggles(el)[0]);
  expect(sent.at(-1)).toBeUndefined();
  expect(pressed(el)).toEqual([false]);
  // The next design starts with the scale chosen last
  const next = panel({ ...IMAGE, url: '/next.png' });
  press(toggles(next)[0]);
  expect(sent.at(-1)).toMatchObject({ scale: 2, opacity: 0.5 });
});

test('one design at a time; pages, links and Figma embeds have no button', () => {
  const el = panel([
    IMAGE,
    { ...IMAGE, url: '/b.png' },
    { type: 'link', url: '/c' },
    { type: 'iframe', url: '/d' },
    { type: 'figma', url: 'https://www.figma.com/design/a?x=1' },
  ]);
  toggles(el).forEach((toggle) => {
    press(toggle);
  });
  expect(pressed(el)).toEqual([false, true]);
  expect(sent.at(-1)).toMatchObject({ src: new URL('/b.png', location.href).href });
});

test('it stays when the story renders again, and ends with a story of other designs', () => {
  const el = panel(IMAGE);
  press(toggles(el)[0]);
  ready?.();
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual(sent[0]);
  panel({ ...IMAGE, url: '/other.png' });
  ready?.();
  expect(sent).toHaveLength(2);
  expect(pressed(el)).toEqual([false]);
  ready?.();
  expect(sent).toHaveLength(2);
});

const laid = (): HTMLImageElement[] => [
  ...document.querySelectorAll<HTMLImageElement>('img[data-soroe-design]'),
];

test('the preview puts the image on the corner of the component, in the size of the design', async () => {
  rendered?.({ viewMode: 'docs' });
  expect(previewSent).toEqual([]);
  rendered?.({ viewMode: 'story' });
  expect(previewSent).toEqual([READY]);
  const component = document.querySelector('#component');
  if (component === null) throw new Error('no component');
  component.getBoundingClientRect = () => new DOMRect(16, 20, 100, 40);
  const overlay: Overlay = {
    src: '/a.png',
    scale: 2,
    opacity: 0.5,
    difference: false,
    x: 3,
    y: -5,
  };
  show?.(overlay);
  await waitFor(() => laid().length === 1);
  const [img] = laid();
  if (img === undefined) throw new Error('no image');
  Object.defineProperty(img, 'naturalWidth', { value: 200 });
  img.dispatchEvent(new Event('load'));
  expect(img.style).toMatchObject({
    left: '19px',
    top: '15px',
    width: '100px',
    opacity: '0.5',
    mixBlendMode: 'normal',
    pointerEvents: 'none',
  });
  show?.({ ...overlay, difference: true });
  await waitFor(() => laid()[0]?.style.mixBlendMode === 'difference');
  expect(laid()).toHaveLength(1);
  show?.();
  expect(laid()).toEqual([]);
  // Turned off while it loads
  show?.(overlay);
  cleanup?.();
  await Bun.sleep(5);
  expect(laid()).toEqual([]);
});

test('to show the difference, the page gets a color of its own until the image goes, unless the story has one', async () => {
  const { documentElement: page, body } = document;
  // happy-dom does not take the system color `Canvas`, so the style of the page is a plain object here
  const style = { backgroundColor: '' };
  Object.defineProperty(page, 'style', { configurable: true, get: () => style });
  const overlay: Overlay = {
    src: '/a.png',
    scale: 1,
    opacity: 1,
    difference: true,
    x: 0,
    y: 0,
  };
  /** The color of the page while the image is over it. */
  const during = async (shown: Overlay): Promise<string> => {
    show?.(shown);
    await waitFor(() => laid().length === 1);
    const now = style.backgroundColor;
    // Before the image has arrived, its size is not known
    expect(laid()[0]?.style.width).toBe('');
    show?.();
    return now;
  };
  try {
    // Without the difference, the image only covers: the page stays as it is
    expect(await during({ ...overlay, difference: false })).toBe('');
    // Colors blend with what the page paints, and a bare page paints nothing
    expect(await during(overlay)).toBe('Canvas');
    expect(style.backgroundColor).toBe('');
    // What the page had in its own style comes back
    style.backgroundColor = 'inherit';
    expect(await during(overlay)).toBe('Canvas');
    expect(style.backgroundColor).toBe('inherit');
    style.backgroundColor = '';

    // The story paints the page itself, with a color or with an image
    // oxlint-disable-next-line no-restricted-syntax -- one case after the other, on the same page
    for (const [property, value] of [
      ['backgroundColor', 'rgb(10, 20, 30)'],
      ['backgroundImage', 'linear-gradient(red, blue)'],
      ['backgroundImage', 'url("/paper.png")'],
    ] as const) {
      body.style[property] = value;
      // oxlint-disable-next-line no-await-in-loop -- as above
      expect([value, await during(overlay)]).toEqual([value, '']);
      body.style[property] = '';
    }
  } finally {
    Reflect.deleteProperty(page, 'style');
  }
});
