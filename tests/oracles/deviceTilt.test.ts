/**
 * A device seen from another side stays inside the place it has on the canvas.
 *
 *   any device, any angle  → no corner of it, front or back, lies outside its own box
 *   any drag               → the angle stays within 75° each way
 *
 * The corners are put through the CSS transform by the product written here from the definition
 * in CSS Transforms, not by the code that chose the scale.
 */
import { expect } from 'bun:test';

import { integer, record } from 'fast-check';

import { pulled, tilt } from '../../src/client/manager/canvas/deviceTilt';
import { oracle } from './oracle';

/** The numbers in `scale(a) perspective(bpx) rotateX(cdeg) rotateY(ddeg)`. */
const numbers = (css: string): number[] => (css.match(/-?[\d.]+(?:e-?\d+)?/gu) ?? []).map(Number);

const degree = integer({ min: -75, max: 75 });
const side = integer({ min: 40, max: 3000 });

oracle({
  law: 'for every size and angle, the whole device is seen inside its own box',
  authority: 'docs/essentials/viewport.md, "Angle" and "Device frame"',
  inputs: record({ w: side, h: side, depth: integer({ min: 0, max: 40 }), x: degree, y: degree }),
  edges: [
    { w: 40, h: 3000, depth: 40, x: 75, y: 75 },
    { w: 3000, h: 40, depth: 40, x: -75, y: -75 },
    { w: 40, h: 40, depth: 40, x: 0, y: 75 },
  ],
  check: async ({ w, h, depth, x, y }) => {
    const [scale = 0, far = 0, tip = 0, turn = 0] = numbers(tilt({ w, h }, depth, { x, y }));
    expect([tip, turn]).toEqual([x, y]);
    expect(scale).toBeLessThanOrEqual(1);
    const [a, b] = [(tip * Math.PI) / 180, (turn * Math.PI) / 180];
    const corners = [-1, 1].flatMap((i) =>
      [-1, 1].flatMap((j) => [0, -depth].map((z) => [(i * w) / 2, (j * h) / 2, z] as const)),
    );
    for (const [px, py, pz] of corners) {
      // rotateY, then rotateX, then the division by the distance
      const x1 = px * Math.cos(b) + pz * Math.sin(b);
      const z1 = pz * Math.cos(b) - px * Math.sin(b);
      const y2 = py * Math.cos(a) - z1 * Math.sin(a);
      const z2 = py * Math.sin(a) + z1 * Math.cos(a);
      const k = scale / (1 - z2 / far);
      expect(Math.abs(x1 * k)).toBeLessThanOrEqual(w / 2 + 0.01);
      expect(Math.abs(y2 * k)).toBeLessThanOrEqual(h / 2 + 0.01);
    }
  },
});

oracle({
  law: 'for every drag, the angle stays within 75° each way',
  authority: 'docs/essentials/viewport.md, "Angle"',
  inputs: record({
    x: degree,
    y: degree,
    right: integer({ min: -900, max: 900 }),
    down: integer({ min: -900, max: 900 }),
  }),
  edges: [{ x: 75, y: -75, right: -1, down: -1 }],
  check: async ({ x, y, right, down }) => {
    const within = (n: number): number => Math.max(-75, Math.min(75, n));
    expect(pulled({ x, y }, right, down)).toEqual({ x: within(x - down), y: within(y + right) });
  },
});
