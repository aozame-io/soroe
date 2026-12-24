/** Lining up with what stands around, while something is dragged. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all } from '../../../tests/stage';
import type { Box } from '../src/canvas/geometry';
import { snapped } from '../src/canvas/snapping';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import { canvas, clear, onScreen, open, pointer, shape, thing } from './editorStage';
import { cells, fileOf, vertex } from './samples';

const box = (x: number, y: number, width = 40, height = 20): Box => ({ x, y, width, height });
const both = { reach: 6, axes: ['x', 'y'] } as const;

describe('where a box lines up', () => {
  test('an edge with an edge, and the line goes over both', () => {
    expect(snapped(box(103, 200), [box(100, 0, 90)], both)).toEqual({
      x: -3,
      y: undefined,
      lines: [{ from: { x: 100, y: 0 }, to: { x: 100, y: 220 } }],
    });
  });
  test('the middles, also when no edge is near', () => {
    const { y, lines } = snapped(box(300, 44), [box(0, 0, 40, 100)], both);
    expect(y).toBe(-4);
    expect(lines).toEqual([{ from: { x: 0, y: 50 }, to: { x: 340, y: 50 } }]);
  });
  test('the nearest of several, with a line for each place that lines up', () => {
    const { x, lines } = snapped(box(101, 200), [box(96, 0), box(100, 100)], both);
    expect(x).toBe(-1);
    expect(lines.map(({ from }) => from.x)).toEqual([100, 120, 140]);
  });
  test('nothing further away than the reach, nor along an axis that is not asked for', () => {
    expect(snapped(box(107, 200), [box(100, 0)], both).lines).toEqual([]);
    expect(snapped(box(103, 3), [box(100, 0)], { reach: 6, axes: ['y'] })).toMatchObject({
      x: undefined,
      y: -3,
    });
  });
});

describe('in the editor', () => {
  setupDom();
  let two: Diagram;
  beforeAll(async () => {
    const places = ['x="43" y="40"', 'x="300" y="200"'];
    two = await readDrawio(
      fileOf(
        cells(
          places
            .map((at, i) => vertex(`s${String(i)}`, '', '', `${at} width="100" height="40"`))
            .join(''),
        ),
      ),
    );
  });
  afterEach(clear);
  const guides = (): number => all('[data-part="guide"]').length;
  /** Takes the second shape by its middle to there. */
  const take = async (x: number, y: number, mods: object = {}): Promise<void> => {
    pointer('pointerdown', thing('s1'), onScreen(350, 220));
    pointer('pointermove', canvas(), onScreen(x, y), mods);
    await flush();
  };

  test('a shape lands in line with another rather than on the grid, and the guide goes', async () => {
    const editor = await open({ diagram: two });
    await take(95, 220);
    expect(guides()).toBeGreaterThan(0);
    pointer('pointerup', canvas(), onScreen(95, 220));
    await flush();
    expect(guides()).toBe(0);
    expect(shape(editor.now(), 's1').box).toMatchObject({ x: 43, y: 200 });
  });
  test('Ctrl leaves the guides too, and Escape takes them away', async () => {
    await open({ diagram: two });
    await take(95, 220, { ctrlKey: true });
    expect(guides()).toBe(0);
    pointer('pointermove', canvas(), onScreen(95, 221));
    await flush();
    expect(guides()).toBeGreaterThan(0);
    canvas().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush();
    expect(guides()).toBe(0);
  });
});
