/**
 * Cutting a picture (packages/ui/jsx/lib/cropMath.ts, behind `ImageCrop` and `AvatarUpload`): the
 * file that is written shows nothing but the picture, whatever the person did before.
 *
 *   fit({ zoom: 0.2, x: 9 })            → as much of the picture as fits, at its edge, never past it
 *   turned 30°, in a 16:9 frame         → nearer, so that no corner of the frame is off the picture
 *   larger around a finger              → what was under the finger is still under it
 *
 * The expected answers use only what the docs say the numbers mean: `x`, `y` are the point of the
 * picture at the middle of the frame, and the file is the frame. Where a corner of the file comes
 * from on the picture is found by turning `placing` around, with the arithmetic of a canvas.
 *
 * Not covered: pictures narrower than a pixel, and zooms past 50.
 */
import { expect } from 'bun:test';

import { boolean, constantFrom, double, integer, record, type Arbitrary } from 'fast-check';

import {
  changed,
  fit,
  mirrored,
  placing,
  type Area,
  type Crop,
} from '../../../packages/ui/jsx/lib/cropMath';
import { oracle } from '../oracle';

type Case = { picture: Area; ratio: number; crop: Crop };

const part = double({ min: -0.5, max: 1.5, noNaN: true });
const crops: Arbitrary<Crop> = record({
  x: part,
  y: part,
  zoom: double({ min: 0.2, max: 12, noNaN: true }),
  rotation: double({ min: -720, max: 720, noNaN: true }),
  flip: boolean(),
});
const cases: Arbitrary<Case> = record({
  picture: record({
    width: integer({ min: 1, max: 6000 }),
    height: integer({ min: 1, max: 6000 }),
  }),
  ratio: constantFrom(1, 16 / 9, 9 / 16, 4 / 3, 3, 0.25),
  crop: crops,
});

const MOST = 50;
const OUT = { width: 400 };
const WHOLE: Crop = { x: 0.5, y: 0.5, zoom: 1, rotation: 0, flip: false };

/** Where a point of the written file comes from on the picture: what a canvas does, backwards. */
function from(matrix: readonly number[], point: readonly [number, number]): [number, number] {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = matrix;
  const det = a * d - b * c;
  const [x, y] = [point[0] - e, point[1] - f];
  return [(d * x - c * y) / det, (a * y - b * x) / det];
}

const outOf = (ratio: number): Area => ({ width: OUT.width, height: OUT.width / ratio });

oracle<Case>({
  law: 'For every picture, frame and crop: after fit, every corner of the written file comes from the picture, and with zoom 1 one of them from its very edge',
  authority: 'docs/ui/components/cropping.md ("The frame never shows anything but the picture")',
  inputs: cases,
  edges: [
    { picture: { width: 4000, height: 3000 }, ratio: 1, crop: WHOLE },
    { picture: { width: 1, height: 1 }, ratio: 3, crop: { ...WHOLE, rotation: 45 } },
    { picture: { width: 6000, height: 1 }, ratio: 0.25, crop: { ...WHOLE, x: 9, y: -9, zoom: 0 } },
    {
      picture: { width: 300, height: 500 },
      ratio: 16 / 9,
      crop: { ...WHOLE, rotation: -180, flip: true },
    },
    {
      picture: { width: 300, height: 500 },
      ratio: 16 / 9,
      crop: { ...WHOLE, rotation: 90.0001, zoom: 50 },
    },
  ],
  check: async ({ picture, ratio, crop }) => {
    const fitted = fit(crop, picture, ratio, MOST);
    const out = outOf(ratio);
    const matrix = placing(fitted, picture, ratio, out);
    const corners = (
      [
        [0, 0],
        [out.width, 0],
        [0, out.height],
        [out.width, out.height],
      ] as const
    ).map((corner) => from(matrix, corner));
    // A thousandth of a pixel of the picture: what is left of adding up floats
    const slack = 1e-3 + Math.max(picture.width, picture.height) * 1e-9;
    corners.forEach(([x, y]) => {
      expect(x).toBeGreaterThanOrEqual(-slack);
      expect(x).toBeLessThanOrEqual(picture.width + slack);
      expect(y).toBeGreaterThanOrEqual(-slack);
      expect(y).toBeLessThanOrEqual(picture.height + slack);
    });
    expect(fitted.zoom).toBeGreaterThanOrEqual(1);
    expect(fitted.zoom).toBeLessThanOrEqual(MOST);
    // What is inside already is left alone
    expect(fit(fitted, picture, ratio, MOST)).toEqual(fitted);
    if (fitted.zoom === 1) {
      const toEdge = Math.min(
        ...corners.flatMap(([x, y]) => [x, picture.width - x, y, picture.height - y]),
      );
      expect(Math.abs(toEdge)).toBeLessThanOrEqual(slack);
    }
    await Promise.resolve();
  },
});

oracle<Case>({
  law: 'For every crop: the point of the picture that x and y name is written at the middle of the file, and a mirror shown twice is the picture again',
  authority:
    'packages/ui/jsx/lib/cropMath.ts (the `Crop` type: "the point of the picture at the middle of the frame")',
  inputs: cases,
  edges: [
    {
      picture: { width: 640, height: 360 },
      ratio: 1,
      crop: { ...WHOLE, x: 0.25, y: 0.75, zoom: 2 },
    },
    {
      picture: { width: 640, height: 360 },
      ratio: 1,
      crop: { ...WHOLE, rotation: 180, flip: true },
    },
    // Found by ORACLE_RUNS=5000 ORACLE_SEED=7: an angle that was brought into the range lost its last digit
    {
      picture: { width: 1, height: 1 },
      ratio: 1,
      crop: { ...WHOLE, rotation: -149.27934608830853 },
    },
    // Found by ORACLE_RUNS=1000 ORACLE_SEED=5: not turned at all, but a -0 that a mirror made a 0
    { picture: { width: 1, height: 1 }, ratio: 1, crop: { ...WHOLE, rotation: -0 } },
  ],
  check: async ({ picture, ratio, crop }) => {
    const fitted = fit(crop, picture, ratio, MOST);
    const out = outOf(ratio);
    const [x, y] = from(placing(fitted, picture, ratio, out), [out.width / 2, out.height / 2]);
    expect(x).toBeCloseTo(fitted.x * picture.width, 4);
    expect(y).toBeCloseTo(fitted.y * picture.height, 4);
    expect(mirrored(mirrored(fitted))).toEqual(fitted);
    await Promise.resolve();
  },
});

type Pinch = Case & { times: number; at: { x: number; y: number } };

oracle<Pinch>({
  law: 'For every crop and every point of the frame: making it larger around that point keeps what was under it',
  authority:
    'docs/ui/components/cropping.md ("Two fingers, or the wheel, make it larger around where they are")',
  inputs: record({
    picture: record({
      width: integer({ min: 16, max: 6000 }),
      height: integer({ min: 16, max: 6000 }),
    }),
    ratio: constantFrom(1, 16 / 9, 9 / 16),
    crop: crops,
    times: double({ min: 1, max: 4, noNaN: true }),
    at: record({
      x: double({ min: -0.5, max: 0.5, noNaN: true }),
      y: double({ min: -0.5, max: 0.5, noNaN: true }),
    }),
  }).map((pinch) => Object.assign(pinch, { at: { x: pinch.at.x, y: pinch.at.y / pinch.ratio } })),
  edges: [
    {
      picture: { width: 800, height: 600 },
      ratio: 1,
      crop: WHOLE,
      times: 2,
      at: { x: 0.5, y: 0.5 },
    },
    {
      picture: { width: 800, height: 600 },
      ratio: 1,
      crop: { ...WHOLE, rotation: 33, flip: true },
      times: 1,
      at: { x: -0.5, y: 0 },
    },
  ],
  check: async ({ picture, ratio, crop, times, at }) => {
    const before = fit(crop, picture, ratio, MOST);
    const after = changed(before, picture, ratio, { zoom: times, at }, MOST * 4);
    const out = outOf(ratio);
    const spot: [number, number] = [
      out.width / 2 + at.x * out.width,
      out.height / 2 + at.y * out.width,
    ];
    const [wasX, wasY] = from(placing(before, picture, ratio, out), spot);
    const [x, y] = from(placing(after, picture, ratio, out), spot);
    expect(x).toBeCloseTo(wasX, 3);
    expect(y).toBeCloseTo(wasY, 3);
    expect(after.zoom).toBeCloseTo(before.zoom * times, 6);
    await Promise.resolve();
  },
});
