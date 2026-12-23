/** What Measure draws: distances and scales, by their exact places (happy-dom). */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();

type Place = { left: string; top: string; width: string; height: string };
const placeOf = ({ style }: HTMLElement): Place => ({
  left: style.left,
  top: style.top,
  width: style.width,
  height: style.height,
});
const at = (left: number, top: number, width: number, height: number): Place => ({
  left: `${String(left)}px`,
  top: `${String(top)}px`,
  width: `${String(width)}px`,
  height: `${String(height)}px`,
});
const all = (root: ParentNode, selector: string): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
const labelsOf = (root: ParentNode): [string, string, string][] =>
  all(root, '.label').map((l) => [l.textContent, l.style.left, l.style.top]);
function boxed(rect: DOMRect): HTMLElement {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => rect;
  document.body.append(el);
  return el;
}
afterEach(() => {
  document.body.replaceChildren();
});

describe('dragged distances', () => {
  const draw = async (scale: number, from: [number, number], to: [number, number]) => {
    const { drawMeasured } = await import('../../../src/addons/measure/marks');
    const marks = document.createElement('div');
    drawMeasured(marks, scale, { x: from[0], y: from[1] }, { x: to[0], y: to[1] });
    return marks;
  };

  test('straight ones are a line of one screen pixel, whichever way they were dragged', async () => {
    const across = await draw(1, [90, 100.4], [40, 100.4]);
    expect(all(across, '.line').map((l) => l.className)).toEqual(['line across']);
    expect(all(across, '.line').map(placeOf)).toEqual([at(40, 100, 50, 1)]);
    expect(all(across, '.area')).toHaveLength(0);
    expect(labelsOf(across)).toEqual([['50', '48px', '108.4px']]);

    // At half the size, a page's two pixels are one on the screen
    const down = await draw(0.5, [60.4, 200], [60.4, 100]);
    expect(all(down, '.line').map((l) => l.className)).toEqual(['line down']);
    expect(all(down, '.line').map(placeOf)).toEqual([at(60, 100, 2, 100)]);
    expect(labelsOf(down)).toEqual([['100', '76.4px', '116px']]);
  });

  test('slanted ones are an area with both sides and the diagonal', async () => {
    const marks = await draw(1, [130, 90], [100, 50]);
    expect(all(marks, '.line')).toHaveLength(0);
    expect(all(marks, '.area').map(placeOf)).toEqual([at(100, 50, 30, 40)]);
    expect(labelsOf(marks)).toEqual([['30 × 40  ⤡ 50', '108px', '58px']]);
  });

  test('labels stay in the window, and off the rulers', async () => {
    const { THICKNESS } = await import('../../../src/addons/measure/rulerSize');
    const far = await draw(1, [0, 0], [5000, 6000]);
    expect(labelsOf(far)[0]?.slice(1)).toEqual([
      `${String(innerWidth - 2)}px`,
      `${String(innerHeight - 2)}px`,
    ]);
    const near = await draw(1, [500, 500], [-50, -60]);
    const edge = `${String(THICKNESS + 2)}px`;
    expect(labelsOf(near)[0]?.slice(1)).toEqual([edge, edge]);
    const small = await draw(0.5, [500, 500], [-50, -60]);
    expect(labelsOf(small)[0]?.[1]).toBe(`${String(THICKNESS * 2 + 2)}px`);
  });
});

test('gaps: both elements, the lines between them, and dashes where they do not face each other', async () => {
  const { drawGaps } = await import('../../../src/addons/measure/marks');
  const marks = document.createElement('div');
  // Below and to the right, not overlapping on either side
  drawGaps(marks, 1, boxed(new DOMRect(100, 100, 40, 20)), boxed(new DOMRect(200, 180, 60, 30)));
  expect(all(marks, '.area').map(placeOf)).toEqual([at(100, 100, 40, 20), at(200, 180, 60, 30)]);
  const solid = all(marks, '.line:not(.dashed)');
  const dashed = all(marks, '.line.dashed');
  expect(solid.map((l) => l.className).toSorted()).toEqual(['line across', 'line down']);
  expect(dashed.map((l) => l.className).toSorted()).toEqual([
    'line across dashed',
    'line down dashed',
  ]);
  // 60 to the right, 60 down; the dashed ones have no number
  expect(labelsOf(marks).map(([text]) => text)).toEqual(['60', '60']);

  // One above the other: a single line down, with its number beside the middle
  const stacked = document.createElement('div');
  drawGaps(stacked, 1, boxed(new DOMRect(100, 100, 50, 20)), boxed(new DOMRect(100, 160, 50, 20)));
  expect(all(stacked, '.line').map(placeOf)).toEqual([at(125, 120, 1, 40)]);
  expect(labelsOf(stacked)).toEqual([['40', '129px', '132px']]);
  // Side by side
  const beside = document.createElement('div');
  drawGaps(beside, 1, boxed(new DOMRect(100, 100, 20, 50)), boxed(new DOMRect(160, 100, 20, 50)));
  expect(all(beside, '.line').map(placeOf)).toEqual([at(120, 125, 40, 1)]);
  expect(labelsOf(beside)).toEqual([['40', '132px', '129px']]);
});

describe('scales', () => {
  test('numbers stand at the pixels of the page they name, also when it is scrolled', async () => {
    const { createScales } = await import('../../../src/addons/measure/scales');
    const { THICKNESS } = await import('../../../src/addons/measure/rulerSize');
    const scales = createScales();
    expect([scales.top.type, scales.left.type]).toEqual(['button', 'button']);
    const numbers = (ruler: Element) =>
      [...ruler.querySelectorAll('text')].map((n) => [n.textContent, n.getAttribute('transform')]);
    const path = (ruler: Element): string => ruler.querySelector('path')?.getAttribute('d') ?? '';
    scales.draw(1);
    expect(numbers(scales.top)).toContainEqual(['100', 'translate(103 11)']);
    expect(numbers(scales.left)).toContainEqual(['100', 'translate(11 97) rotate(-90)']);
    // The long tick of a number goes from edge to edge, across the ruler
    expect(path(scales.top)).toContain(`M100 0V${String(THICKNESS)}`);
    expect(path(scales.left)).toContain(`M0 100H${String(THICKNESS)}`);
    // Only round values are named, and there are many more ticks than numbers
    expect(numbers(scales.top).every(([n]) => Number(n) % 10 === 0)).toBe(true);
    const ticks = [...path(scales.top).matchAll(/M/gu)].length;
    expect(ticks).toBeGreaterThan(numbers(scales.top).length * 3);

    const own = Object.getOwnPropertyDescriptor(globalThis, 'scrollY');
    Object.defineProperty(globalThis, 'scrollY', { configurable: true, value: 40 });
    scales.draw(1);
    expect(numbers(scales.left)).toContainEqual(['100', 'translate(11 57) rotate(-90)']);
    expect(numbers(scales.top)).toContainEqual(['100', 'translate(103 11)']);
    expect(scales.top.querySelectorAll('svg')).toHaveLength(1); // drawn anew, not twice
    if (own === undefined) {
      Reflect.deleteProperty(globalThis, 'scrollY');
    } else {
      Object.defineProperty(globalThis, 'scrollY', own);
    }
    scales.draw(0.5);
    expect(numbers(scales.top)).toContainEqual(['100', 'translate(106 22)']);
  });

  test('they mark the pointer until it leaves', async () => {
    const { createScales } = await import('../../../src/addons/measure/scales');
    const scales = createScales();
    const marks = [scales.top, scales.left].map((r) => {
      const mark = r.querySelector<HTMLElement>('.at');
      if (mark === null) throw new Error('no mark');
      return mark;
    });
    expect(marks.map((m) => m.hidden)).toEqual([true, true]);
    scales.point({ x: 12, y: 34 });
    expect(marks.map((m) => m.hidden)).toEqual([false, false]);
    expect([marks[0]?.style.left, marks[1]?.style.top]).toEqual(['12px', '34px']);
    scales.point(undefined);
    expect(marks.map((m) => m.hidden)).toEqual([true, true]);
  });
});
