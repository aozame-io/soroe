/** The base that knows nothing of diagrams: places, sight, steps to go back, handles and marks. */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import {
  awayFrom,
  bearing,
  boxAround,
  boxFrom,
  holdsBox,
  turned,
  wholeTurn,
} from '../src/canvas/geometry';
import { moveOnGrid, onGrid, pointOnGrid } from '../src/canvas/grid';
import { cursorOf, follows, resized } from '../src/canvas/handles';
import { begin, record, redo, settle, undo } from '../src/canvas/history';
import { mark, svgText } from '../src/canvas/marks';
import { framed, neighbor, picked } from '../src/canvas/selection';
import {
  fitted,
  MAX_SCALE,
  nextStep,
  pushed,
  reveal,
  toScreen,
  toSheet,
  zoomedAt,
} from '../src/canvas/view';

const BOX = { x: 10, y: 20, width: 100, height: 50 };

test('it imports nothing from outside its folder, so that other editors can stand on it', async () => {
  const dir = join(import.meta.dir, '../src/canvas');
  const files = await Array.fromAsync(new Bun.Glob('*.ts').scan({ cwd: dir, absolute: true }));
  const texts = await Promise.all(files.map((file) => Bun.file(file).text()));
  const outside = texts
    .flatMap((text) => Array.from(text.matchAll(/ from '([^']+)'/gu), ([, path = '']) => path))
    .filter((path) => !/^\.\/[^/]+$/u.test(path));
  expect(files.length).toBeGreaterThan(5);
  expect(outside).toEqual([]);
});

describe('geometry', () => {
  test('a box is the same whichever corner it was drawn from', () => {
    expect(boxFrom({ x: 5, y: 9 }, { x: 1, y: 2 })).toEqual({ x: 1, y: 2, width: 4, height: 7 });
    expect(boxAround([])).toBeUndefined();
    expect(holdsBox(BOX, { x: 10, y: 20, width: 100, height: 51 })).toBe(false);
  });
  test('a turn goes clockwise, and up is 0 degrees', () => {
    const right = turned({ x: 0, y: -10 }, { x: 0, y: 0 }, 90);
    expect(right.x).toBeCloseTo(10);
    expect(right.y).toBeCloseTo(0);
    expect(bearing({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(90);
    expect(wholeTurn(-90)).toBe(270);
  });
  test('the distance to a piece ends at its ends', () => {
    const [a, b] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];
    expect(awayFrom({ x: 5, y: 3 }, a, b)).toBe(3);
    expect(awayFrom({ x: 13, y: 4 }, a, b)).toBe(5);
    expect(awayFrom({ x: 3, y: 4 }, a, a)).toBe(5);
  });
});

describe('grid', () => {
  test('a grid of 0 is none', () => {
    expect(onGrid(13, 10)).toBe(10);
    expect(onGrid(13, 0)).toBe(13);
    expect(pointOnGrid({ x: 16, y: 4 }, 10)).toEqual({ x: 20, y: 0 });
  });
  test('something that lies beside the grid comes onto it as it moves, on the axes it moves on', () => {
    expect(moveOnGrid({ x: 13, y: 7 }, { x: 9, y: 0 }, 10)).toEqual({ x: 7, y: 0 });
  });
});

describe('view', () => {
  const view = { x: 100, y: 50, scale: 2 };
  test('a place on the screen and the one under it on the sheet', () => {
    expect(toSheet(view, { x: 20, y: 40 })).toEqual({ x: 110, y: 70 });
    expect(toScreen(view, { x: 110, y: 70 })).toEqual({ x: 20, y: 40 });
  });
  test('the sheet under the pointer stays there when it is zoomed, and the scale has ends', () => {
    const at = { x: 30, y: 60 };
    const near = zoomedAt(view, at, 3);
    expect(toSheet(near, at).x).toBeCloseTo(toSheet(view, at).x, 9);
    expect(toSheet(near, at).y).toBeCloseTo(toSheet(view, at).y, 9);
    expect(zoomedAt(view, at, 100).scale).toBe(MAX_SCALE);
  });
  test('it is pushed as paper is by a hand', () => {
    expect(pushed(view, { x: 20, y: -10 })).toEqual({ x: 90, y: 55, scale: 2 });
  });
  test('the buttons stop at whole scales', () => {
    expect(nextStep(1.1, 1)).toBe(1.25);
    expect(nextStep(1, -1)).toBe(0.75);
    expect(nextStep(8, 1)).toBe(8);
  });
  test('a drawing is fitted in the middle, and a small one is not made larger', () => {
    const small = fitted(BOX, { width: 1000, height: 500 });
    expect(small.scale).toBe(1);
    expect(toScreen(small, { x: 60, y: 45 })).toEqual({ x: 500, y: 250 });
    expect(fitted({ ...BOX, width: 2000 }, { width: 1064, height: 500 }).scale).toBe(0.5);
  });
  test('what is out of sight comes into it, and what is in sight moves nothing', () => {
    const from = { x: 0, y: 0, scale: 1 };
    const screen = { width: 300, height: 200 };
    expect(reveal(from, { ...BOX, x: 30, y: 30 }, screen)).toEqual(from);
    expect(reveal(from, { ...BOX, x: 400, y: 30 }, screen)).toEqual({ x: 224, y: 0, scale: 1 });
    expect(reveal(from, { ...BOX, x: -80, y: 30 }, screen).x).toBe(-104);
  });
});

describe('history', () => {
  test('goes back and forth, and a new step forgets what was undone', () => {
    let steps = record(record(begin('a'), 'b'), 'c');
    steps = undo(undo(steps));
    expect(steps.now.value).toBe('a');
    expect(undo(steps)).toBe(steps);
    steps = redo(steps);
    expect(steps.now.value).toBe('b');
    steps = record(steps, 'd');
    expect(redo(steps)).toBe(steps);
    expect(undo(steps).now.value).toBe('b');
  });
  test('steps of one group are one, until something comes between', () => {
    let steps = record(record(begin(0), 1, 'move'), 2, 'move');
    expect(steps.past).toHaveLength(1);
    steps = record(settle(steps), 3, 'move');
    expect(undo(steps).now.value).toBe(2);
    expect(record(steps, 3)).toBe(steps);
  });
  test('keeps 200 steps', () => {
    let steps = begin(0);
    for (let i = 1; i <= 250; i += 1) steps = record(steps, i);
    expect(steps.past).toHaveLength(200);
  });
});

describe('handles', () => {
  test('the opposite corner stays, also when the box is turned', () => {
    expect(resized(BOX, 'nw', { x: 10, y: 5 })).toEqual({ x: 20, y: 25, width: 90, height: 45 });
    // Turned a quarter, its right side looks down
    const long = resized(BOX, 'e', { x: 0, y: 30 }, { rotation: 90 });
    expect([long.width, long.height].map(Math.round)).toEqual([130, 50]);
  });
  test('keeps its proportion, grows from the middle, and never turns inside out', () => {
    const even = resized(BOX, 'se', { x: 100, y: 0 }, { keepsRatio: true });
    expect([even.width, even.height]).toEqual([200, 100]);
    expect(resized(BOX, 's', { x: 0, y: 50 }, { keepsRatio: true }).width).toBe(200);
    expect(resized(BOX, 'e', { x: 10, y: 0 }, { fromMiddle: true })).toEqual({
      x: 0,
      y: 20,
      width: 120,
      height: 50,
    });
    expect(resized(BOX, 'e', { x: -500, y: 0 }).width).toBe(1);
  });
  test('several things keep their places in the frame around them', () => {
    const to = { x: 0, y: 0, width: 200, height: 50 };
    expect(follows({ x: 60, y: 20, width: 50, height: 50 }, BOX, to)).toEqual({
      x: 100,
      y: 0,
      width: 100,
      height: 50,
    });
  });
  test('the pointer looks the way a turned box is pulled', () => {
    expect(cursorOf('n', 0)).toBe('ns-resize');
    expect(cursorOf('n', 90)).toBe('ew-resize');
    expect(cursorOf('se', 0)).toBe('nwse-resize');
  });
});

describe('selection', () => {
  test('Shift adds and takes away', () => {
    expect(picked(['a'], 'b', false)).toEqual(['b']);
    expect(picked(['a'], 'b', true)).toEqual(['a', 'b']);
    expect(picked(['a', 'b'], 'a', true)).toEqual(['b']);
    expect(framed(['a'], ['a', 'c'], true)).toEqual(['a', 'c']);
  });
  test('the next one, and none after the last', () => {
    expect(neighbor(['a', 'b'], [], 1)).toBe('a');
    expect(neighbor(['a', 'b'], ['a'], 1)).toBe('b');
    expect(neighbor(['a', 'b'], ['b'], 1)).toBeUndefined();
    expect(neighbor(['a', 'b'], ['a'], -1)).toBeUndefined();
  });
});

test('a mark as text is safe XML, and what is undefined is left out', () => {
  const drawn = mark('text', { x: 1.23456, title: '"<&>"', fill: undefined }, ['a < b & c']);
  expect(svgText(drawn)).toBe(
    '<text x="1.23" title="&quot;&lt;&amp;&gt;&quot;">a &lt; b &amp; c</text>',
  );
});
