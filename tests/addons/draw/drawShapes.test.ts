/** The shapes of the draw addon: how they are drawn, and what the eraser touches. */
import { describe, expect, test } from 'bun:test';

import {
  aim,
  constrained,
  isStrokeKind,
  pathOf,
  type Point,
  type Shape,
  type Stroke,
  touches,
} from '../../../packages/ui/draw/shapes';

const at = (x: number, y: number): Point => ({ x, y });
const stroke = (kind: Stroke['kind'], ...points: Point[]): Stroke => ({
  kind,
  points,
  color: '#e5232e',
  width: 4,
});
const text: Shape = {
  kind: 'text',
  text: 'Hi',
  points: [at(10, 10), at(50, 30)],
  color: '#e5232e',
  width: 4,
};

test('a tool draws a stroke, or does something else', () => {
  expect(['pen', 'arrow', 'text', 'eraser', 'none'].filter((tool) => isStrokeKind(tool))).toEqual([
    'pen',
    'arrow',
  ]);
});

describe('paths', () => {
  test('a line and a rectangle join their corners', () => {
    expect(pathOf(stroke('line', at(0, 0), at(10, 5)))).toBe('M0.0 0.0L10.0 5.0');
    expect(pathOf(stroke('rectangle', at(0, 0), at(10, 5)))).toBe(
      'M0.0 0.0L10.0 0.0L10.0 5.0L0.0 5.0Z',
    );
  });

  test('an ellipse fills the box of the drag, in whichever direction it went', () => {
    const path = 'M0.0 5.0A10.0 5.0 0 0 1 20.0 5.0A10.0 5.0 0 0 1 0.0 5.0Z';
    expect(pathOf(stroke('ellipse', at(0, 0), at(20, 10)))).toBe(path);
    expect(pathOf(stroke('ellipse', at(20, 10), at(0, 0)))).toBe(path);
  });

  test('an arrow has its head at the end', () => {
    const path = pathOf(stroke('arrow', at(0, 0), at(100, 0)));
    expect(path).toStartWith('M0.0 0.0L100.0 0.0M84.2 -8.6');
    expect(path).toContain('L100.0 0.0L84.2 8.6');
  });

  test('a pen stroke goes from its first point to its last, and a single one is a dot', () => {
    const path = pathOf(stroke('pen', at(0, 0), at(10, 0), at(20, 10), at(30, 10)));
    expect(path).toBe('M0.0 0.0Q10.0 0.0 15.0 5.0Q20.0 10.0 25.0 10.0L30.0 10.0');
    expect(pathOf(stroke('pen', at(3, 4)))).toBe('M3.0 4.0L3.0 4.0');
  });
});

test('Shift draws in steps of 45°, squares and circles', () => {
  const near = ({ x, y }: Point): Point => at(Math.round(x), Math.round(y));
  expect(near(constrained('line', at(0, 0), at(100, 8)))).toEqual(at(100, 0));
  expect(near(constrained('arrow', at(0, 0), at(-50, 48)))).toEqual(at(-49, 49));
  expect(constrained('rectangle', at(0, 0), at(30, -10))).toEqual(at(30, -30));
  expect(constrained('ellipse', at(0, 0), at(-10, 30))).toEqual(at(-30, 30));
});

test('an arrow is about its tip, a text about its start, the others about their middle', () => {
  expect(aim(stroke('arrow', at(0, 0), at(10, 5)))).toEqual(at(10, 5));
  expect(aim(text)).toEqual(at(10, 10));
  expect(aim(stroke('pen', at(0, 0), at(40, 20), at(10, 0)))).toEqual(at(20, 10));
});

describe('the eraser', () => {
  const touching = (shape: Shape, p: Point): boolean => touches(shape, p, 3);

  test('touches a line up to its width and its own radius', () => {
    const line = stroke('line', at(0, 0), at(100, 0));
    expect(touching(line, at(50, 5))).toBe(true);
    expect(touching(line, at(50, 6))).toBe(false);
    expect(touching(line, at(106, 0))).toBe(false);
  });

  test('goes through the inside of a rectangle and an ellipse', () => {
    for (const kind of ['rectangle', 'ellipse'] as const) {
      const shape = stroke(kind, at(0, 0), at(100, 60));
      expect(touching(shape, at(50, 30))).toBe(false);
      expect(touching(shape, at(50, 60))).toBe(true);
      expect(touching(shape, at(0, 30))).toBe(true);
    }
    // The corner of the box is not on the ellipse
    expect(touching(stroke('ellipse', at(0, 0), at(100, 60)), at(0, 0))).toBe(false);
  });

  test('takes a dot, and a text anywhere in its box', () => {
    expect(touching(stroke('pen', at(5, 5)), at(8, 5))).toBe(true);
    expect(touching(text, at(30, 20))).toBe(true);
    expect(touching(text, at(30, 34))).toBe(false);
  });
});
