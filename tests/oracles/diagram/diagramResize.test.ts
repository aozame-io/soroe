/**
 * Pulling a handle of a shape in the diagram editor leaves the opposite side or corner where it is on the screen,
 * however the shape is turned; pulled from the middle, the middle stays; and it never turns inside out.
 *
 * Where a corner is on the screen is worked out here from the box and its turn (a rotation about its middle), not by
 * the code under test.
 */
import { expect } from 'bun:test';

import { boolean, constantFrom, integer, record } from 'fast-check';

import type { Box } from '../../../packages/diagram/src/canvas/geometry';
import { resized } from '../../../packages/diagram/src/canvas/handles';
import { oracle } from '../oracle';

/** Which way each handle looks from the middle: the point that stays looks the other way. */
const WAYS = {
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
  nw: [-1, -1],
} as const;
type Name = keyof typeof WAYS;
type Input = {
  box: Box;
  name: Name;
  x: number;
  y: number;
  rotation: number;
  keepsRatio: boolean;
  fromMiddle: boolean;
};

const inputs = record({
  box: record({
    x: integer({ min: -300, max: 300 }),
    y: integer({ min: -300, max: 300 }),
    width: integer({ min: 1, max: 500 }),
    height: integer({ min: 1, max: 500 }),
  }),
  name: constantFrom<Name>('n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'),
  x: integer({ min: -900, max: 900 }),
  y: integer({ min: -900, max: 900 }),
  rotation: integer({ min: 0, max: 359 }),
  keepsRatio: boolean(),
  fromMiddle: boolean(),
});

function onScreen(box: Box, rotation: number, [x, y]: readonly [number, number]): [number, number] {
  const turn = (rotation * Math.PI) / 180;
  const [dx, dy] = [(x * box.width) / 2, (y * box.height) / 2];
  return [
    box.x + box.width / 2 + dx * Math.cos(turn) - dy * Math.sin(turn),
    box.y + box.height / 2 + dx * Math.sin(turn) + dy * Math.cos(turn),
  ];
}

const FIRST: Input = {
  box: { x: 0, y: 0, width: 100, height: 40 },
  name: 'se',
  x: 0,
  y: 0,
  rotation: 0,
  keepsRatio: false,
  fromMiddle: false,
};

oracle<Input>({
  law: 'a handle leaves the opposite side where it is, and with Alt the middle',
  authority: 'docs/ui/diagram.md "With a mouse"',
  inputs,
  edges: [
    { ...FIRST, x: -500, y: -500 },
    { ...FIRST, name: 'n', y: 900, rotation: 90 },
    { ...FIRST, name: 'w', x: 900, rotation: 45, keepsRatio: true },
    { ...FIRST, name: 'nw', x: 900, y: 900, fromMiddle: true, rotation: 180 },
  ],
  async check({ box, name, x, y, rotation, keepsRatio, fromMiddle }) {
    const next = resized(box, name, { x, y }, { rotation, keepsRatio, fromMiddle });
    expect(next.width).toBeGreaterThan(0);
    expect(next.height).toBeGreaterThan(0);
    const [wayX, wayY] = WAYS[name];
    const stays: [number, number] = fromMiddle ? [0, 0] : [-wayX, -wayY];
    const [before, after] = [onScreen(box, rotation, stays), onScreen(next, rotation, stays)];
    expect(after[0]).toBeCloseTo(before[0], 6);
    expect(after[1]).toBeCloseTo(before[1], 6);
    if (keepsRatio) expect(next.width / next.height / (box.width / box.height)).toBeCloseTo(1, 6);
  },
});
