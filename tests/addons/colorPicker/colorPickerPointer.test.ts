/** Picking a color by pointing, for browsers without an eyedropper: which color, and the label (happy-dom). */
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import type { Picked } from '../../../src/addons/colorPicker/shared';
import { setupDom } from '../../dom';

setupDom();

const COLORS: Record<string, [number, number, number, number]> = {
  '#ff0000': [255, 0, 0, 255],
  '#00ff00': [0, 255, 0, 255],
};
const RED = { color: [255, 0, 0, 1], use: 'Text color' };
const GREEN = { color: [0, 255, 0, 1], use: 'Background color' };

let rects: DOMRect[] = [];
beforeAll(() => {
  let color = '';
  Object.assign(HTMLCanvasElement.prototype, {
    getContext: () => ({
      clearRect: () => undefined,
      fillRect: () => undefined,
      set fillStyle(value: string) {
        color = value;
      },
      // A color the canvas does not know leaves the one before; here red, to be seen
      getImageData: () => ({
        data: color === 'nonsense' ? COLORS['#ff0000'] : (COLORS[color] ?? [0, 0, 0, 0]),
      }),
    }),
  });
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: { supports: (_: string, value: string) => value !== 'nonsense' && value !== '' },
  });
  Range.prototype.getClientRects = () => rects as unknown as DOMRectList;
});

describe('at a point', () => {
  test('the text color on the lines of the text, edges included, and the background beside them', async () => {
    const { colorAt } = await import('../../../src/addons/colorPicker/pointer');
    const el = document.createElement('p');
    el.textContent = 'Hi';
    Object.assign(el.style, { color: '#ff0000', backgroundColor: '#00ff00' });
    document.body.append(el);
    rects = [new DOMRect(10, 10, 20, 10), new DOMRect(10, 20, 5, 10)];
    for (const [x, y] of [
      [15, 15],
      [10, 10],
      [30, 20],
      [12, 28],
    ] as const)
      expect(colorAt(el, { x, y }), `${String(x)},${String(y)}`).toEqual(RED as Picked);
    for (const [x, y] of [
      [9, 15],
      [31, 15],
      [15, 9],
      [20, 28],
      [12, 31],
    ] as const)
      expect(colorAt(el, { x, y }), `${String(x)},${String(y)}`).toEqual(GREEN as Picked);
    el.remove();
  });

  test('a shape without a fill or stroke gives what is behind it', async () => {
    const { colorAt } = await import('../../../src/addons/colorPicker/pointer');
    const box = document.createElement('div');
    box.style.backgroundColor = '#00ff00';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.style.setProperty('fill', 'nonsense');
    svg.style.setProperty('stroke', 'none');
    box.append(svg);
    document.body.append(box);
    expect(colorAt(svg)).toEqual(GREEN as Picked);
    box.remove();
  });
});

describe('pointing', () => {
  let stop: (() => void) | undefined;
  let picked: [Picked | undefined, Element | undefined][];
  let button: HTMLButtonElement;
  const heard: string[] = [];
  const label = (): HTMLElement | null => document.querySelector('[data-soroe-color-picker]');
  const cursors = (): number =>
    [...document.querySelectorAll('style')].filter((s) => s.textContent.includes('crosshair'))
      .length;

  beforeEach(async () => {
    rects = [];
    picked = [];
    heard.length = 0;
    button = document.createElement('button');
    button.style.backgroundColor = '#00ff00';
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'keydown'])
      button.addEventListener(type, () => {
        heard.push(type);
      });
    document.body.append(button);
    document.elementFromPoint = () => button;
    const { pointAtColor } = await import('../../../src/addons/colorPicker/pointer');
    stop = pointAtColor((what, el) => {
      picked.push([what, el]);
    });
  });
  afterEach(() => {
    stop?.();
    document.body.replaceChildren();
  });
  const move = (x: number, y: number): void => {
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
  };

  test('says how to use it, then the color under the pointer, beside it and in the window', () => {
    expect(label()?.textContent).toBe('Click to pick a color. Esc cancels.');
    expect(cursors()).toBe(1);
    move(100, 200);
    expect(label()?.textContent).toBe('#00ff00  Background color');
    expect(label()?.querySelector('span')?.style.background).toBe('#00ff00');
    expect([label()?.style.left, label()?.style.top]).toEqual(['114px', '218px']);
    move(innerWidth, innerHeight);
    expect([label()?.style.left, label()?.style.top]).toEqual([
      `${String(innerWidth - 4)}px`,
      `${String(innerHeight - 4)}px`,
    ]);
    // Outside of everything the last one stays
    document.elementFromPoint = () => null;
    move(5, 5);
    expect(label()?.textContent).toBe('#00ff00  Background color');
  });

  test('a tap picks what it lands on without a move before it, and the story hears nothing', () => {
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      button.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, detail: 1 }));
    expect(heard).toEqual([]);
    expect(picked).toEqual([[GREEN as Picked, button]]);
    expect([label(), cursors()]).toEqual([null, 0]);
    button.click();
    expect(heard).toEqual(['click']);
  });

  test('a click from the keyboard picks what was shown, not what is at its made-up place', () => {
    move(1, 1);
    const other = document.createElement('i');
    document.body.append(other);
    document.elementFromPoint = () => other;
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    expect(picked).toEqual([[GREEN as Picked, button]]);
  });

  test('other keys go on to the story and pick nothing', () => {
    move(1, 1);
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    expect(heard).toEqual(['keydown']);
    expect(picked).toEqual([]);
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(heard).toEqual(['keydown']);
    expect(picked).toEqual([[undefined, undefined]]);
  });
});
