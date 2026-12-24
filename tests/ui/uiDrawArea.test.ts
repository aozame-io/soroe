/** `DrawArea`, and the drawing over an area of `@soroe/ui/draw` below it: what is told, kept and shown. */
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import type { DrawAreaProps, DrawShape as Shape } from '../../packages/ui/jsx/index';
import { jsx, useState } from '../../vendor/preact';
import { flush, setupDom } from '../dom';
import { all, clear, draw, named, one } from '../stage';

setupDom();
const ui = await import('../../packages/ui/jsx/index');
const { ja } = await import('../../packages/ui/jsx/lib/wordsJa');
const { DrawArea, drawingSvg, UiProvider } = ui;

/** The area is 500 wide at (100, 50): a pixel of the screen is two in the drawing. */
let boxes: { mockRestore: () => void };
beforeEach(() => {
  boxes = spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(100, 50, 500, 300),
  );
  HTMLElement.prototype.setPointerCapture = () => undefined;
});
afterEach(() => {
  clear();
  boxes.mockRestore();
});

const root = (): ShadowRoot => {
  const shadow = one('[data-soroe-draw]').shadowRoot;
  if (shadow === null) throw new Error('no drawing');
  return shadow;
};
const glass = (): HTMLElement => {
  const el = root().querySelector<HTMLElement>('.glass');
  if (el === null) throw new Error('no glass');
  return el;
};
const drawn = (): number => root().querySelectorAll('.board > *').length;
const point = (type: string, [x, y]: readonly [number, number]): void => {
  glass().dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      composed: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType: 'mouse',
    }),
  );
};
const stroke = (from: readonly [number, number], to: readonly [number, number]): void => {
  point('pointerdown', from);
  point('pointermove', to);
  point('pointerup', to);
};
const key = (el: Element, name: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...more,
  });
  el.dispatchEvent(event);
  return event;
};
const press = async (name: string): Promise<void> => {
  named(name).click();
  await flush(1);
};

const LINE: Shape = {
  kind: 'line',
  points: [
    { x: 0, y: 0 },
    { x: 100, y: 100 },
  ],
  color: '#e5232e',
  width: 4,
};

/** An app that keeps the drawing. It gives back a copy, as one that saves it does. */
const told: (readonly Shape[])[] = [];
function App(more: Record<string, unknown>) {
  const [shapes, setShapes] = useState<readonly Shape[]>([LINE]);
  return jsx(DrawArea, {
    label: 'Photo',
    children: jsx('img', { alt: '' }),
    value: shapes,
    onChange: (next: readonly Shape[]) => {
      told.push(next);
      setShapes(structuredClone(next));
    },
    ...more,
  });
}

describe('an app that keeps the drawing', () => {
  beforeEach(() => {
    told.length = 0;
  });

  test('a stroke is told in thousandths of the width, and undo takes it back, also after the app gave back a copy', async () => {
    draw(App, { defaultTool: 'line' });
    expect(drawn()).toBe(1);
    stroke([100, 50], [350, 175]);
    await flush(1);
    expect(told.at(-1)).toEqual([
      LINE,
      {
        kind: 'line',
        points: [
          { x: 0, y: 0 },
          { x: 500, y: 250 },
        ],
        color: '#e5232e',
        width: 8,
      },
    ]);
    expect(named('Redo').getAttribute('aria-disabled')).toBe('true');
    await press('Undo');
    expect([told.at(-1), drawn()]).toEqual([[LINE], 1]);
    await press('Redo');
    expect(drawn()).toBe(2);
    await press('Erase everything');
    expect([told.at(-1), drawn()]).toEqual([[], 0]);
  });

  test('what goes on beside the area ends at its edge', () => {
    draw(App, { defaultTool: 'line' });
    stroke([200, 100], [900, 900]);
    expect(told.at(-1)?.at(-1)?.points.at(-1)).toEqual({ x: 1000, y: 600 });
  });

  test('another drawing from the app replaces the one that is shown, and cannot be undone', () => {
    draw(DrawArea, { label: 'Photo', children: null, value: [LINE] });
    draw(DrawArea, { label: 'Photo', children: null, value: [LINE, { ...LINE, width: 9 }] });
    expect(drawn()).toBe(2);
    expect(named('Undo').getAttribute('aria-disabled')).toBe('true');
  });
});

describe('the tools', () => {
  test('nothing is in hand at first, and a color and a width are taken from the bar', async () => {
    const seen: (readonly Shape[])[] = [];
    draw<DrawAreaProps>(DrawArea, {
      label: 'Photo',
      children: null,
      onChange: (next: readonly Shape[]) => void seen.push(next),
    });
    expect(glass().hidden).toBe(true);
    await press('Rectangle');
    await press('Blue');
    await press('Thick');
    expect(glass().hidden).toBe(false);
    stroke([100, 50], [200, 150]);
    expect(seen.at(-1)?.[0]).toMatchObject({ kind: 'rectangle', color: '#1a73e8', width: 16 });
    expect(all('[aria-pressed="true"]').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Rectangle',
      'Blue',
      'Thick',
    ]);
  });

  test('an app chooses the tools and the colors, and the drawing it starts with', () => {
    draw<DrawAreaProps>(DrawArea, {
      label: 'Photo',
      children: null,
      tools: ['pen', 'eraser'],
      colors: [{ value: '#0f7b4d', title: 'Fine' }],
      defaultValue: [LINE],
    });
    expect(all('button').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Pen',
      'Eraser',
      'Fine',
      'Thin',
      'Medium',
      'Thick',
      'Undo',
      'Redo',
      'Erase everything',
    ]);
    expect(named('Fine').getAttribute('aria-pressed')).toBe('true');
    expect(drawn()).toBe(1);
  });

  test('to read only, it has no bar, and what is under it can be used', () => {
    draw<DrawAreaProps>(DrawArea, {
      label: 'Photo',
      children: null,
      value: [LINE],
      readOnly: true,
      defaultTool: 'pen',
    });
    expect([all('button').length, glass().hidden, drawn()]).toEqual([0, true, 1]);
  });

  test('it is taken off the page with its drawing', () => {
    draw(DrawArea, { label: 'Photo', children: null, value: [LINE] });
    const el = one('[data-soroe-draw]');
    clear();
    expect(el.isConnected).toBe(false);
  });
});

describe('with the keys', () => {
  test('the arrow keys move a cross from the middle, Enter starts and ends, and Escape puts the pen away', async () => {
    told.length = 0;
    draw(App, { defaultTool: 'line' });
    expect(glass().getAttribute('role')).toBe('application');
    expect(glass().ariaLabel).toStartWith('Photo. Draw here');
    glass().focus();
    key(glass(), 'Enter');
    key(glass(), 'ArrowRight', { shiftKey: true });
    key(glass(), 'Enter');
    expect(told.at(-1)?.at(-1)?.points).toEqual([
      { x: 500, y: 300 },
      { x: 600, y: 300 },
    ]);
    expect(root().querySelector('[data-cross]')).not.toBeNull();
    glass().dispatchEvent(new FocusEvent('blur'));
    expect(root().querySelector('[data-cross]')).toBeNull();
    key(glass(), 'Escape');
    await flush(1);
    expect(glass().hidden).toBe(true);
  });

  test('Ctrl+Z works in the bar and over the drawing, and a key beside them is left to the page', async () => {
    draw(App, { defaultTool: 'line' });
    stroke([100, 50], [200, 150]);
    await flush(1);
    expect(key(named('Pen'), 'z', { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(drawn()).toBe(1);
    expect(key(glass(), 'z', { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(true);
    expect(drawn()).toBe(2);
    expect(key(document.body, 'z', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(key(document.body, 'ArrowRight').defaultPrevented).toBe(false);
    expect(key(named('Pen'), 'a').defaultPrevented).toBe(false);
  });

  test('a text is written in a field that has a name, in the language of the provider', async () => {
    draw(UiProvider, {
      locale: 'ja',
      words: { ja },
      children: jsx(DrawArea, { label: '写真', children: null, defaultTool: 'text' }),
    });
    expect(glass().ariaLabel).toStartWith('写真');
    point('pointerdown', [200, 100]);
    point('pointerup', [200, 100]);
    const field = root().querySelector('textarea');
    expect(field?.ariaLabel).toBe('文字');
    if (field === null) return;
    field.value = '山';
    key(field, 'Enter');
    await flush(1);
    expect(root().querySelector('.board .text')?.textContent).toBe('山');
  });
});

describe('the drawing as a picture', () => {
  const size = { width: 640, height: 360 };

  test('it is as large as the photo, in the numbers of the drawing', () => {
    const svg = drawingSvg([LINE], size);
    expect(svg).toContain('width="640" height="360" viewBox="0 0 1000 562.5"');
    expect(svg).toContain('<path d="M0.0 0.0L100.0 100.0" stroke="#e5232e" stroke-width="4"/>');
  });

  test('a text keeps its lines, and nothing in it or in its color is read as markup', () => {
    const svg = drawingSvg(
      [
        {
          kind: 'text',
          text: '<b>\n"a" & b',
          points: [
            { x: 10, y: 20 },
            { x: 90, y: 60 },
          ],
          color: '"><script>',
          width: 4,
        },
      ],
      size,
    );
    const page = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect([...page.querySelectorAll('tspan')].map((el) => el.textContent)).toEqual([
      '<b>',
      '"a" & b',
    ]);
    expect(page.querySelector('script, b')).toBeNull();
    expect(page.querySelector('text')?.getAttribute('fill')).toBe('"><script>');
  });
});
