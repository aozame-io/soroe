/** What Inspect says about an element, row by row (happy-dom). */
import { afterEach, beforeAll, expect, jest, test } from 'bun:test';

import type { PreviewApi } from '../../../src/previewApi';
import type { StoryContext } from '../../../src/shared/types';
import { TIP, type TipDelay } from '../../../src/ui/addons/devtools/shared';
import { flush, setupDom } from '../../support/dom';

setupDom();

let rendered: ((ctx: StoryContext) => unknown) | undefined;
let cleanup: (() => unknown) | undefined;
let setDelay: ((delay: TipDelay) => void) | undefined;
const show = (inspect: unknown, viewMode = 'story'): void => {
  rendered?.({ globals: { inspect }, viewMode, parameters: {} } as unknown as StoryContext);
};
const overlay = (): Element | null => document.querySelector('[data-soroe-inspect]');

beforeAll(async () => {
  // Black, but white where asked for the page's own color
  let color = '';
  Object.assign(HTMLCanvasElement.prototype, {
    getContext: () => ({
      clearRect: () => undefined,
      fillRect: () => undefined,
      set fillStyle(value: string) {
        color = value;
      },
      getImageData: () => ({
        data: /canvas|white/iu.test(color)
          ? [255, 255, 255, 255]
          : [0, 0, 0, color === '' || color === 'transparent' ? 0 : 255],
      }),
    }),
  });
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: { supports: (_: string, value: string) => ['black', 'white', 'red'].includes(value) },
  });
  Object.assign(document, { getAnimations: () => [] });
  const { default: addon } = await import('../../../src/ui/addons/devtools/preview');
  expect(addon.initialGlobals).toEqual({ inspect: false });
  addon.setup?.({
    emit: () => undefined,
    on: (event: string, fn: typeof setDelay) => {
      if (event === TIP) setDelay = fn;
    },
    onDocsRendered: () => undefined,
    onStoryRendered: (fn: typeof rendered) => {
      rendered = fn;
    },
    onStoryCleanup: (fn: typeof cleanup) => {
      cleanup = fn;
    },
  } as unknown as PreviewApi);
  setDelay?.(0);
  // What draws the box is read when Inspect is first turned on
  show(true);
  await import('#ui/inspect');
  await flush();
});
afterEach(() => {
  jest.useRealTimers();
  cleanup?.();
  document.body.replaceChildren();
});

/** Points at an element made from `html`; the heading, and each row's name and value. */
function labelFor(html: string): { title: string; rows: Map<string, HTMLElement>; rest: string } {
  show(false);
  document.body.innerHTML = html;
  const el = document.body.firstElementChild;
  document.elementFromPoint = () => el;
  show(true);
  document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
  const label = overlay()?.lastElementChild?.firstElementChild;
  const [title, grid] = [...(label?.children ?? [])];
  const cells = [...(grid?.children ?? [])] as HTMLElement[];
  // 名前と値が交互に並ぶ
  const rows = new Map<string, HTMLElement>();
  cells.forEach((value, i) => {
    if (i % 2 === 1) rows.set(cells[i - 1]?.textContent ?? '', value);
  });
  return {
    title: title?.textContent ?? '',
    rows,
    rest: cells.length % 2 === 1 ? (cells.at(-1)?.textContent ?? '') : '',
  };
}
const swatch = (cell: HTMLElement | undefined): string | undefined =>
  cell?.querySelector<HTMLElement>(':scope > span > span')?.style.background;

test('names the element by its id and its first three classes', () => {
  expect(labelFor('<p>x</p>').title).toBe('p  0 × 0');
  expect(labelFor('<p id="i" class="a b c">x</p>').title).toBe('p#i.a.b.c  0 × 0');
  expect(labelFor('<p class="a b c d">x</p>').title).toBe('p.a.b.c…  0 × 0');
});

test('the rows of plain text: colors with a swatch, contrast, and no gap', () => {
  const { rows, rest } = labelFor(
    '<p style="color: black; background-color: white; background-image: none; opacity: 1; display: block; margin: 1px; border: 2px solid; padding: 3px 4px">x</p>',
  );
  expect([...rows.keys()]).toEqual([
    'font',
    'color',
    'background',
    'Contrast',
    'margin',
    'border',
    'padding',
  ]);
  expect(rows.get('color')?.textContent).toBe('black');
  expect(swatch(rows.get('color'))).toBe('black');
  expect(swatch(rows.get('background'))).toBe('white');
  expect(rows.get('Contrast')?.textContent).toBe('21.00 ✓ AAA');
  expect(rows.get('margin')?.textContent).toBe('1');
  expect(rows.get('border')?.textContent).toBe('2');
  expect(rows.get('padding')?.textContent).toBe('3 4 3 4');
  expect(rest).toBe('');
});

test('a gap for flex and grid only; no contrast without text of its own', () => {
  ['flex', 'inline-grid'].forEach((display) => {
    const { rows } = labelFor(`<div style="display: ${display}; gap: 4px"><b>x</b></div>`);
    expect(rows.get('gap')?.textContent).toBe(`4px (${display})`);
    expect(rows.has('Contrast')).toBe(false);
  });
});

test('variables: a swatch for colors only, eight at most, and how many more there are', () => {
  const uses = (n: number): string => {
    const names = Array.from({ length: n }, (_, i) => `--v${String(i)}`);
    return `<p style="${names.map((v) => `${v}: ${v === '--v0' ? 'red' : '4px'}`).join(';')}; padding: ${names.map((v) => `var(${v})`).join(' ')}">x</p>`;
  };
  const eight = labelFor(uses(8));
  expect([...eight.rows.keys()].filter((k) => k.startsWith('--'))).toHaveLength(8);
  expect(eight.rest).toBe('');
  expect(swatch(eight.rows.get('--v0'))).toBe('red');
  expect(eight.rows.get('--v1')?.textContent).toBe('4px');
  expect(swatch(eight.rows.get('--v1'))).toBeUndefined();
  const ten = labelFor(uses(10));
  expect([...ten.rows.keys()].filter((k) => k.startsWith('--'))).toHaveLength(8);
  expect(ten.rest).toBe('+2 var()');
});

test('it is there for stories with the global on, and leaves nothing behind', () => {
  const before = document.documentElement.children.length;
  labelFor('<p style="opacity: 1; background-image: none">x</p>');
  expect(overlay()).not.toBeNull();
  show(false);
  expect(overlay()).toBeNull();
  expect(document.documentElement.children).toHaveLength(before);
  show(true, 'docs');
  expect(overlay()).toBeNull();
  show(undefined);
  expect(overlay()).toBeNull();
});

/** Points at the element of `selector`; the boxes are drawn at once, whatever the delay. */
const pointAt = (selector: string): void => {
  const el = document.querySelector(selector);
  document.elementFromPoint = () => el;
  document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
  expect(overlay()?.childElementCount).toBeGreaterThan(0);
};
const said = (): string => overlay()?.textContent ?? '';

test('the description waits until the pointer rests on an element', () => {
  jest.useFakeTimers();
  document.body.innerHTML = '<p>a</p><i>b</i>';
  setDelay?.(60);
  show(true);
  pointAt('p');
  expect(said()).toBe('');
  jest.advanceTimersByTime(59);
  expect(said()).toBe('');
  // On the same element the waiting goes on; on another one it starts again
  pointAt('p');
  pointAt('i');
  jest.advanceTimersByTime(59);
  expect(said()).toBe('');
  jest.advanceTimersByTime(1);
  expect(said()).toStartWith('i ');
});

test('the description is there at once, or never', () => {
  jest.useFakeTimers();
  document.body.innerHTML = '<p>a</p><i>b</i>';
  setDelay?.(0);
  show(true);
  pointAt('p');
  expect(said()).toStartWith('p ');
  setDelay?.('off');
  expect(said()).toBe('');
  pointAt('i');
  jest.advanceTimersByTime(10_000);
  expect(said()).toBe('');
});
