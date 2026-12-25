/** How a color is written and read, and how a shape of a color picker takes the pointer and the keys. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();
const { holdFace, stepFor } = await import('../../../packages/ui/jsx/lib/colorDrag');
const { faceOf, isOnRing } = await import('../../../packages/ui/jsx/lib/colorShapes');
const { inkOn, parseColor, formatColor } = await import('../../../packages/ui/jsx/lib/colorSpaces');

describe('the written forms of a color', () => {
  test('are read whichever way they are written', () => {
    expect(parseColor('hsl(240 60% 60%)')).toBe('#5c5cd6');
    expect(parseColor('HSL(120deg, 100%, 25%, 0.25)')).toBe('#00800040');
    expect(parseColor('rgb(100% 0% 50%)')).toBe('#ff0080');
    expect(parseColor('rgba(91, 91, 214, 0.5)')).toBe('#5b5bd680');
    expect(parseColor(' ABCD ')).toBe('#aabbccdd');
    expect(parseColor('#5b5bd6ff')).toBe('#5b5bd6');
    // The red, green and blue of a screen, as the CSS Color specification gives them in Oklch
    expect(parseColor('oklch(62.8% 0.2577 29.23)')).toBe('#ff0000');
    expect(parseColor('oklch(0.8664 0.2948 142.5)')).toBe('#00ff00');
    expect(parseColor('oklch(45.2% 0.3132 264.05 / 50%)')).toBe('#0000ff80');
  });
  test('what is no color is none', () => {
    for (const text of ['', 'red', 'rgb(1 2)', 'rgb(1 2 3', '#12345', 'lab(50% 0 0)']) {
      expect(parseColor(text)).toBeUndefined();
    }
  });
  test('a color that a screen cannot show keeps its lightness and hue, and loses chroma', () => {
    const shown = parseColor('oklch(70% 0.4 150)') ?? '';
    const [light, chroma, hue] = /\((?<l>[\d.]+)% (?<c>[\d.]+) (?<h>[\d.]+)\)/u
      .exec(formatColor(shown, 'oklch'))
      ?.slice(1)
      .map(Number) ?? [0, 0, 0];
    expect(Math.abs((light ?? 0) - 70)).toBeLessThan(0.5);
    expect(Math.abs((hue ?? 0) - 150)).toBeLessThan(1);
    expect(chroma).toBeLessThan(0.3);
  });
  test('each format is written as CSS takes it', () => {
    expect(formatColor('#5b5bd6', 'rgb')).toBe('rgb(91 91 214)');
    expect(formatColor('#5b5bd680', 'rgb')).toBe('rgb(91 91 214 / 50.2%)');
    expect(formatColor('#ff0000', 'hsl')).toBe('hsl(0 100% 50%)');
    expect(formatColor('#808080', 'oklch')).toMatch(/^oklch\(59\.\d+% 0 0\)$/u);
    expect(formatColor('nothing', 'hex')).toBe('#000000');
  });
  test('a mark on a color is black on light ones and white on dark ones', () => {
    expect(['#ffffff', '#ffff00', '#000000', '#0000ff', '#5b5bd6'].map(inkOn)).toEqual([
      '#000000',
      '#000000',
      '#ffffff',
      '#ffffff',
      '#ffffff',
    ]);
  });
});

describe('a shape that is pressed or dragged', () => {
  const pointer = (kind: string, at: Partial<Record<'clientX' | 'clientY' | 'button', number>>) =>
    Object.assign(new Event(kind, { bubbles: true, cancelable: true }), {
      button: 0,
      pointerId: 1,
      ...at,
    });
  function hold(takes?: (point: { x: number; y: number }) => boolean) {
    const box = document.createElement('div');
    const face = document.createElement('span');
    const input = document.createElement('input');
    box.append(face, input);
    document.body.append(box);
    face.getBoundingClientRect = () => new DOMRect(100, 50, 200, 100);
    face.setPointerCapture = () => undefined;
    const tell = mock((_point: { x: number; y: number }): void => undefined);
    return { face, input, tell, letGo: holdFace(face, tell, takes) };
  }
  afterEach(() => document.body.replaceChildren());

  test('tells the place of the pointer as a share of its box, and gives the keys the focus', () => {
    const { face, input, tell } = hold();
    const down = pointer('pointerdown', { clientX: 150, clientY: 100 });
    face.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(input);
    face.dispatchEvent(pointer('pointermove', { clientX: 400, clientY: 50 }));
    expect(tell.mock.calls).toEqual([[{ x: 0.25, y: 0.5 }], [{ x: 1.5, y: 0 }]]);
    face.dispatchEvent(pointer('pointerup', {}));
    face.dispatchEvent(pointer('pointermove', { clientX: 150 }));
    expect(tell).toHaveBeenCalledTimes(2);
  });
  test('another button, a place that is not its own, and a move without a press do nothing', () => {
    const { face, tell, letGo } = hold((point) => point.x > 0.5);
    face.dispatchEvent(pointer('pointerdown', { clientX: 150, button: 2 }));
    face.dispatchEvent(pointer('pointerdown', { clientX: 150 }));
    face.dispatchEvent(pointer('pointermove', { clientX: 290 }));
    expect(tell).not.toHaveBeenCalled();
    letGo();
    face.dispatchEvent(pointer('pointerdown', { clientX: 290 }));
    expect(tell).not.toHaveBeenCalled();
  });
  test('the ring takes a press on it and beside it, not one in its middle', () => {
    expect(isOnRing({ x: 0.5, y: 0.06 })).toBe(true);
    expect(isOnRing({ x: 0.5, y: 0.5 })).toBe(false);
    expect(isOnRing({ x: 0.5, y: 0.2 })).toBe(false);
    expect(isOnRing({ x: 0, y: 0 })).toBe(false);
  });
  test('the arrows are steps of one, with Shift of ten; other keys are not its own', () => {
    expect(stepFor('ArrowRight', false)).toEqual({ axis: 0, by: 1 });
    expect(stepFor('ArrowLeft', true)).toEqual({ axis: 0, by: -10 });
    expect(stepFor('ArrowUp', false)).toEqual({ axis: 1, by: 1 });
    expect(stepFor('ArrowDown', true)).toEqual({ axis: 1, by: -10 });
    expect(stepFor('Home', false)).toBeUndefined();
  });
});

describe('the pictures of the shapes', () => {
  test('show the hue they are for, and the disc its brightness', () => {
    const blue = { h: 240, s: 50, v: 50 };
    expect(faceOf('plane', blue)).toContain('#ffffff, #0000ff');
    expect(faceOf('triangle', blue)).toContain('#0000ff 60.00deg');
    expect(faceOf('triangle', blue)).toContain('#ffffff 0.00deg');
    expect(faceOf('disc', blue)).toContain('rgb(0 0 0 / 0.5)');
    expect(faceOf('ring', blue)).toBe(faceOf('ring', { h: 0, s: 0, v: 0 }));
  });
});
