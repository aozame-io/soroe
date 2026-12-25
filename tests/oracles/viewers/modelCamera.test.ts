/**
 * The viewer for 3D models never loses the model: whatever keys, buttons and hands do one after the other,
 * and whatever camera an app has saved, the camera stays where the model can be seen from.
 *
 *   turn 30 · tilt 80 · tilt 80        → { turn: 30, tilt: 90, … }, never upside down
 *   nearer × 1000                      → distance 0.05, never inside out
 *   JSON of a camera                   → the same camera again
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, oneof, record, tuple, type Arbitrary } from 'fast-check';

import {
  moved,
  nearer,
  possible,
  turned,
  VIEWS,
  type Camera,
} from '../../../packages/model/src/orbit';
import { oracle } from '../oracle';

const amount = double({ min: -1e4, max: 1e4, noNaN: true });
const step = oneof(
  record({ does: constantFrom('turn'), x: amount, y: amount }),
  record({ does: constantFrom('move'), x: amount, y: amount }),
  record({
    does: constantFrom('zoom'),
    x: double({ min: 1e-6, max: 1e6, noNaN: true }),
    y: amount,
  }),
);
type Step = { does: string; x: number; y: number };

const after = (camera: Camera, { does, x, y }: Step): Camera => {
  if (does === 'turn') return turned(camera, x, y);
  if (does === 'zoom') return nearer(camera, x);
  return moved(camera, { x, y }, { width: 640, height: 480 });
};

function isSeen(camera: Camera): void {
  const { turn, tilt, distance, target } = camera;
  expect(turn).toBeGreaterThan(-180);
  expect(turn).toBeLessThanOrEqual(180);
  expect(Math.abs(tilt)).toBeLessThanOrEqual(90);
  expect(distance).toBeGreaterThanOrEqual(0.05);
  expect(distance).toBeLessThanOrEqual(6);
  // Half the diagonal of the model, and what the numbers of a computer leave over
  expect(Math.hypot(...target)).toBeLessThanOrEqual(1 + 1e-9);
}

oracle({
  law: 'after any steps the model can still be seen',
  authority: 'docs/ui/model.md, "A camera of your own"',
  inputs: array(step, { maxLength: 40 }),
  edges: [
    [{ does: 'turn', x: -180, y: 90 }],
    [
      { does: 'move', x: 1e4, y: 0 },
      { does: 'move', x: 1e4, y: 0 },
    ],
    [{ does: 'zoom', x: 1e6, y: 0 }],
  ],
  async check(steps) {
    let camera: Camera = VIEWS.corner;
    steps.forEach((each) => {
      camera = after(camera, each);
      isSeen(camera);
    });
    // As an app saves it
    const text = JSON.stringify(camera);
    // oxlint-disable-next-line typescript/no-unsafe-assignment -- it is the camera written above
    const read: Camera = JSON.parse(text);
    expect(JSON.stringify(possible(read))).toBe(text);
  },
});

const any = double();
const saved: Arbitrary<Camera> = record({
  turn: any,
  tilt: any,
  distance: any,
  target: tuple(any, any, any),
});
oracle({
  law: 'a saved camera with any numbers in it is one that shows the model',
  authority: 'docs/ui/model.md, "A camera of your own"',
  inputs: saved,
  edges: [
    { turn: Number.NaN, tilt: Infinity, distance: 0, target: [1e308, 1e308, -1e308] },
    { turn: -180, tilt: -0, distance: -1, target: [0, 0, 0] },
  ],
  async check(camera) {
    isSeen(possible(camera));
  },
});
