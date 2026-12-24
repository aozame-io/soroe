/** The camera: how it goes around the model, and what is said of where it is. */
import { describe, expect, test } from 'bun:test';

import {
  around,
  axesOf,
  between,
  isSame,
  moved,
  nameOf,
  nearer,
  possible,
  reach,
  sightOf,
  turned,
  VIEWS,
  type Camera,
} from '../src/orbit';

const { front } = VIEWS;

describe('the camera', () => {
  test('goes around and around, and not over the top', () => {
    expect([around(190), around(-190), around(180), around(-180), around(720)]).toEqual([
      -170, 170, 180, 180, 0,
    ]);
    expect(turned(front, 200, 100)).toMatchObject({ turn: -160, tilt: 90 });
  });
  test('comes near and goes away as far as makes sense', () => {
    expect(nearer(front, 2).distance).toBe(0.5);
    expect(nearer(front, 1000).distance).toBe(0.05);
    expect(nearer(front, 0.001).distance).toBe(6);
  });
  test('takes numbers that are none for those of the front', () => {
    const odd: Camera = {
      turn: Number.NaN,
      tilt: Infinity,
      distance: Number.NaN,
      target: [0, Number.NaN, 5],
    };
    expect(possible(odd)).toEqual({ turn: 0, tilt: 0, distance: 1, target: [0, 0, 1] });
  });
  test('has its directions at right angles, also straight above', () => {
    expect(axesOf(VIEWS.right).back[0]).toBeCloseTo(1);
    const { back, up, right } = axesOf(VIEWS.top);
    expect(back[1]).toBeCloseTo(1);
    // The front of the model is at the lower side of the picture
    expect(up[2]).toBeCloseTo(-1);
    expect(right[0]).toBeCloseTo(1);
  });
  test('stands farther back for a narrow picture', () => {
    expect(reach(1, 2)).toBe(reach(1, 1));
    expect(reach(1, 0.5)).toBeGreaterThan(reach(1, 1));
  });
  test('lets the model follow the hand', () => {
    const size = { width: 400, height: 400 };
    const { target } = moved(front, { x: 40, y: -40 }, size);
    // The model goes right and up: the camera looks to the left of it, and below
    expect(target[0]).toBeLessThan(0);
    expect(target[1]).toBeLessThan(0);
    expect(target[2]).toBeCloseTo(0);
    expect(moved(front, { x: 1, y: 1 }, { width: 0, height: 0 })).toBe(front);
  });
  test('glides the shorter way around', () => {
    const [from, to] = [turned(front, 170, 0), turned(front, -170, 0)];
    expect(between(from, to, 0.5).turn).toBe(180);
    expect(between(from, to, 1)).toBe(to);
    expect(isSame(between(from, to, 0), from)).toBe(true);
    expect(isSame(from, to)).toBe(false);
  });
});

describe('what is said of it', () => {
  test('a named view has its name, however near', () => {
    expect(nameOf(nearer(VIEWS.back, 3))).toBe('back');
    expect(nameOf(turned(front, 3, 0))).toBeUndefined();
  });
  test('the side, and from how high', () => {
    expect(sightOf(VIEWS.corner)).toEqual({ side: 'frontRight', height: 'above' });
    expect(sightOf(turned(front, -50, -20))).toEqual({ side: 'frontLeft', height: 'below' });
    expect(sightOf(turned(front, 180, 5))).toEqual({ side: 'back', height: 'level' });
    expect(sightOf(VIEWS.top).height).toBe('top');
    expect(sightOf(VIEWS.bottom).height).toBe('bottom');
  });
});
