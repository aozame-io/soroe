/** Where a picture sits behind a frame: the numbers of a crop, in examples. The promises for every input are in tests/oracles/ui/cropFrame.test.ts. */
import { describe, expect, test } from 'bun:test';

import {
  across,
  angle,
  changed,
  fit,
  mirrored,
  moved,
  outSize,
  placing,
  reshaped,
  tiltOf,
  WHOLE,
  widest,
} from '../../../packages/ui/jsx/lib/cropMath';

const WIDE = { width: 400, height: 200 };
const MOST = 5;

describe('the frame on the picture', () => {
  test('a square frame on a wide picture is as wide as the picture is high, and half as wide at zoom 2', () => {
    expect(widest(WIDE, 1, 0)).toBe(200);
    expect(across(WHOLE, WIDE, 1)).toBe(200);
    expect(across({ ...WHOLE, zoom: 2 }, WIDE, 1)).toBe(100);
    // A frame of the picture's own shape takes all of it
    expect(widest(WIDE, 2, 0)).toBe(400);
    // On its side, the frame's width runs along the picture's height
    expect(widest(WIDE, 2, 90)).toBeCloseTo(200, 9);
  });
  test('turned, less of the picture fits: the corners of the frame have to stay on it', () => {
    const square = { width: 100, height: 100 };
    expect(widest(square, 1, 45)).toBeCloseTo(100 / Math.SQRT2, 9);
    expect(widest(square, 1, 180)).toBeCloseTo(100, 9);
  });
  test('the middle goes no nearer to an edge than the frame reaches, and the zoom stays between 1 and the most', () => {
    expect(fit({ ...WHOLE, x: 0, y: 0 }, WIDE, 1, MOST)).toEqual({ ...WHOLE, x: 0.25 });
    expect(fit({ ...WHOLE, x: 1, y: 1, zoom: 2 }, WIDE, 1, MOST)).toEqual({
      ...WHOLE,
      x: 0.875,
      y: 0.75,
      zoom: 2,
    });
    expect(fit({ ...WHOLE, zoom: 0.1 }, WIDE, 1, MOST).zoom).toBe(1);
    expect(fit({ ...WHOLE, zoom: 99 }, WIDE, 1, MOST).zoom).toBe(MOST);
    expect(fit({ ...WHOLE, rotation: 270 }, WIDE, 1, MOST).rotation).toBe(-90);
  });
});

describe('angles', () => {
  test('are kept between -180 and 180, and the tilt is what is left of the quarter turns', () => {
    expect([0, 180, -180, 190, 360, -270, 725].map(angle)).toEqual([0, 180, 180, -170, 0, 90, 5]);
    expect([0, 10, 80, 90, 100, -50].map(tiltOf)).toEqual([0, 10, -10, 0, 10, 40]);
    // Half way between two quarter turns it belongs to the smaller one
    expect([45, -45, 135, -135].map(tiltOf)).toEqual([45, -45, 45, -45]);
  });
});

describe('moving', () => {
  test('the picture follows the finger: a way to the right shows more of its left', () => {
    const start = { ...WHOLE, zoom: 2 };
    expect(moved(start, WIDE, 1, { x: 0.5, y: 0 }, MOST).x).toBeCloseTo(0.5 - 50 / 400, 9);
    expect(moved(start, WIDE, 1, { x: 0, y: 0.25 }, MOST).y).toBeCloseTo(0.5 - 25 / 200, 9);
  });
  test('mirrored, the same way of the finger goes the other way on the picture', () => {
    const start = { ...WHOLE, zoom: 2, flip: true };
    expect(moved(start, WIDE, 1, { x: 0.5, y: 0 }, MOST).x).toBeCloseTo(0.5 + 50 / 400, 9);
  });
  test('a quarter turned, a way down the screen is a way along the width of the picture', () => {
    const start = { ...WHOLE, zoom: 2, rotation: 90 };
    const next = moved(start, WIDE, 1, { x: 0, y: 0.5 }, MOST);
    expect(next.x).toBeCloseTo(0.5 - 50 / 400, 9);
    expect(next.y).toBeCloseTo(0.5, 9);
  });
});

describe('larger, and turned', () => {
  test('around the middle the point stays, around a corner the corner does', () => {
    expect(changed(WHOLE, WIDE, 1, { zoom: 2 }, MOST)).toEqual({ ...WHOLE, zoom: 2 });
    const corner = changed(WHOLE, WIDE, 1, { zoom: 2, at: { x: -0.5, y: -0.5 } }, MOST);
    // The left top of the frame was at 100, 0 of the picture, and still is: the middle is 50 further in
    expect(corner.x * 400).toBeCloseTo(150, 9);
    expect(corner.y * 200).toBeCloseTo(50, 9);
  });
  test('a quarter turn keeps the size of what is shown where the picture allows it', () => {
    const turned = changed({ ...WHOLE, zoom: 2 }, WIDE, 1, { turn: 90 }, MOST);
    expect(turned.rotation).toBe(90);
    expect(across(turned, WIDE, 1)).toBeCloseTo(100, 9);
    // A frame of the picture's shape shows all of it; on its side only a part fits, so it comes nearer
    const whole = changed(WHOLE, WIDE, 2, { turn: 90 }, MOST);
    expect(whole.zoom).toBe(1);
    expect(across(whole, WIDE, 2)).toBeCloseTo(200, 9);
  });
  test('a mirror turns the tilt the other way, so that the frame shows its own mirror picture', () => {
    expect(mirrored({ ...WHOLE, rotation: 30 })).toEqual({ ...WHOLE, rotation: -30, flip: true });
  });
  test('another shape of the frame keeps the middle, and as much of the size as fits', () => {
    const narrow = reshaped({ ...WHOLE, zoom: 2 }, WIDE, 1, 0.5, MOST);
    // 100 wide was shown; a frame half as wide for its height shows 50
    expect(across(narrow, WIDE, 0.5)).toBeCloseTo(50, 9);
    const wider = reshaped(WHOLE, WIDE, 1, 2, MOST);
    expect(across(wider, WIDE, 2)).toBeCloseTo(200, 9);
    expect([wider.x, wider.y]).toEqual([0.5, 0.5]);
  });
});

describe('what is written', () => {
  test('is as wide as asked, or has every pixel of the picture that is in the frame', () => {
    expect(outSize(WHOLE, WIDE, 1, undefined)).toEqual({ width: 200, height: 200 });
    expect(outSize({ ...WHOLE, zoom: 2 }, WIDE, 2, undefined)).toEqual({ width: 200, height: 100 });
    expect(outSize(WHOLE, WIDE, 16 / 9, 512)).toEqual({ width: 512, height: 288 });
    expect(outSize(WHOLE, WIDE, 1000, 0.2)).toEqual({ width: 1, height: 1 });
  });
  test('the canvas is set so that the picture drawn at 0, 0 puts the frame into it', () => {
    // The middle 200 by 200 of the picture, twice as large
    expect(placing(WHOLE, WIDE, 1, { width: 400, height: 400 })).toEqual([2, 0, -0, 2, -200, 0]);
    const flipped = placing({ ...WHOLE, flip: true }, WIDE, 1, { width: 400, height: 400 });
    expect([flipped[0], flipped[3], flipped[4]]).toEqual([-2, 2, 600]);
  });
});
