/** Models for the stories, made here: a windmill that turns (GLB), a bracket (STL) and a cloud of points (PLY). */

import { range } from './range';
import { box, numbersOfGlb, round, type Triple } from './sampleGlb';

const SOLIDS = {
  box: box(),
  tower: round(0.5, 0.35, 8),
  cone: round(0.5, 0, 8),
  disc: round(0.5, 0.5, 48),
};
const COLORS = {
  grass: [0.25, 0.5, 0.2],
  wall: [0.9, 0.86, 0.76],
  roof: [0.62, 0.16, 0.1],
  wood: [0.32, 0.18, 0.09],
  sail: [0.95, 0.95, 0.92],
} as const;

type Part = {
  solid: keyof typeof SOLIDS;
  color: keyof typeof COLORS;
  at: Triple;
  size: Triple;
};
const PARTS: readonly Part[] = [
  { solid: 'disc', color: 'grass', at: [0, -0.1, 0], size: [2.4, 0.1, 2.4] },
  { solid: 'tower', color: 'wall', at: [0, 0, 0], size: [1.2, 1.7, 1.2] },
  { solid: 'cone', color: 'roof', at: [0, 1.7, 0], size: [1.1, 0.6, 1.1] },
  { solid: 'box', color: 'wood', at: [0, 0.28, 0.55], size: [0.28, 0.56, 0.14] },
  { solid: 'box', color: 'wood', at: [0, 1.05, 0.46], size: [0.2, 0.2, 0.08] },
  { solid: 'box', color: 'wood', at: [0, 1.75, 0.5], size: [0.1, 0.1, 0.5] },
];
/** The parts of a sail that points up; the wheel has four, each a quarter further. */
const SAIL: readonly Part[] = [
  { solid: 'box', color: 'wood', at: [0, 0.6, 0], size: [0.05, 1.2, 0.05] },
  { solid: 'box', color: 'sail', at: [0.14, 0.7, 0], size: [0.24, 0.9, 0.02] },
];

/** A windmill whose wheel turns once in eight seconds. */
export function windmill(): Uint8Array<ArrayBuffer> {
  const { store, solid: stored, file } = numbersOfGlb();
  const solids = new Map(Object.entries(SOLIDS).map(([name, solid]) => [name, stored(solid)]));
  const colors = Object.keys(COLORS);
  const meshes: object[] = [];
  const nodes: object[] = [];
  const put = ({ solid, color, at, size }: Part): number => {
    const { indices, ...attributes } = solids.get(solid) ?? {};
    meshes.push({ primitives: [{ attributes, indices, material: colors.indexOf(color) }] });
    nodes.push({ mesh: meshes.length - 1, translation: at, scale: size });
    return nodes.length - 1;
  };
  const still = PARTS.map(put);
  const sails = [0, 1, 2, 3].map((quarter) => {
    const angle = (quarter * Math.PI) / 4;
    nodes.push({
      children: SAIL.map(put),
      rotation: [0, 0, Math.sin(angle), Math.cos(angle)],
    });
    return nodes.length - 1;
  });
  nodes.push({ name: 'Wheel', children: sails, translation: [0, 1.75, 0.78] });
  const wheel = nodes.length - 1;
  const steps = [0, 1, 2, 3, 4];
  const input = store(new Float32Array(steps.map((step) => step * 2)), 'SCALAR', {
    min: [0],
    max: [8],
  });
  const output = store(
    new Float32Array(
      steps.flatMap((step) => [
        0,
        0,
        Math.sin((step * Math.PI) / 4),
        Math.cos((step * Math.PI) / 4),
      ]),
    ),
    'VEC4',
  );
  return file({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [...still, wheel] }],
    nodes,
    meshes,
    materials: Object.values(COLORS).map((color) => ({
      pbrMetallicRoughness: {
        baseColorFactor: [...color, 1],
        metallicFactor: 0,
        roughnessFactor: 0.8,
      },
    })),
    animations: [
      {
        name: 'Turn',
        channels: [{ sampler: 0, target: { node: wheel, path: 'rotation' } }],
        samplers: [{ input, output }],
      },
    ],
  });
}

/** A bracket as a program for 3D printing writes it: in STL, z up, without a color. */
export function bracket(): Uint8Array<ArrayBuffer> {
  const boxes: readonly [at: Triple, size: Triple][] = [
    [
      [0, 0, 2],
      [60, 40, 4],
    ],
    [
      [-28, 0, 22],
      [4, 40, 36],
    ],
    [
      [-18, 0, 12],
      [16, 4, 16],
    ],
  ];
  const { positions, normals, indices } = SOLIDS.box;
  const file = new Uint8Array(84 + (boxes.length * indices.length * 50) / 3);
  const view = new DataView(file.buffer);
  view.setUint32(80, (boxes.length * indices.length) / 3, true);
  let place = 84;
  const write = (value: number): void => {
    view.setFloat32(place, value, true);
    place += 4;
  };
  boxes.forEach(([at, size]) => {
    range(0, indices.length, 3).forEach((first) => {
      const corners = indices.slice(first, first + 3);
      [0, 1, 2].forEach((axis) => {
        write(normals[(corners[0] ?? 0) * 3 + axis] ?? 0);
      });
      corners.forEach((corner) => {
        ([0, 1, 2] as const).forEach((axis) => {
          write((positions[corner * 3 + axis] ?? 0) * size[axis] + at[axis]);
        });
      });
      place += 2;
    });
  });
  return file;
}

/** Points on a wave, as a scanner makes them: in PLY, each with its color. */
export function cloud(): Uint8Array<ArrayBuffer> {
  const points: string[] = [];
  range(-30, 31).forEach((x) => {
    range(-30, 31).forEach((z) => {
      const y = 5 * Math.cos(Math.hypot(x, z) / 5);
      const part = (y + 5) / 10;
      const color = [Math.round(40 + 190 * part), Math.round(110 + 60 * part), 190];
      points.push([x, y.toFixed(2), z, ...color].join(' '));
    });
  });
  const header = [
    'ply',
    'format ascii 1.0',
    `element vertex ${String(points.length)}`,
    ...['x', 'y', 'z'].map((name) => `property float ${name}`),
    ...['red', 'green', 'blue'].map((name) => `property uchar ${name}`),
    'end_header',
  ];
  return new TextEncoder().encode([...header, ...points, ''].join('\n'));
}
