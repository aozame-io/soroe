/** Models for the stories, made here: a windmill that turns (GLB), a bracket (STL) and a cloud of points (PLY). */

type Triple = readonly [number, number, number];
type Solid = { positions: number[]; normals: number[]; indices: number[] };

const around = (angle: number, radius: number, y: number): Triple => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
];

/** A round solid, wide below and wide above by so much: a cylinder, or a cone with 0 above. */
function round(below: number, above: number, sides: number): Solid {
  const solid: Solid = { positions: [], normals: [], indices: [] };
  const add = (position: Triple, normal: Triple): number => {
    solid.positions.push(...position);
    solid.normals.push(...normal);
    return solid.positions.length / 3 - 1;
  };
  for (let side = 0; side < sides; side += 1) {
    const [a, b] = [(side * 2 * Math.PI) / sides, ((side + 1) * 2 * Math.PI) / sides];
    const out = (angle: number): Triple => around(angle, 1, below - above);
    const wall = [
      add(around(a, below, 0), out(a)),
      add(around(b, below, 0), out(b)),
      add(around(b, above, 1), out(b)),
      add(around(a, above, 1), out(a)),
    ] as const;
    solid.indices.push(wall[0], wall[1], wall[2], wall[0], wall[2], wall[3]);
    for (const [radius, y, up] of [
      [below, 0, -1],
      [above, 1, 1],
    ] as const) {
      const middle = add([0, y, 0], [0, up, 0]);
      const [one, two] = [
        add(around(a, radius, y), [0, up, 0]),
        add(around(b, radius, y), [0, up, 0]),
      ];
      solid.indices.push(middle, ...(up === 1 ? [one, two] : [two, one]));
    }
  }
  return solid;
}

/** A box of 1 × 1 × 1 around the middle. */
function box(): Solid {
  const solid: Solid = { positions: [], normals: [], indices: [] };
  for (const axis of [0, 1, 2])
    for (const way of [-0.5, 0.5]) {
      const first = solid.positions.length / 3;
      for (const [u, v] of [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ] as const) {
        const [position, normal] = [
          [0, 0, 0],
          [0, 0, 0],
        ];
        position[axis] = way;
        position[(axis + 1) % 3] = u;
        position[(axis + 2) % 3] = v;
        normal[axis] = way * 2;
        solid.positions.push(...position);
        solid.normals.push(...normal);
      }
      const turn = way > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      solid.indices.push(...turn.map((corner) => first + corner));
    }
  return solid;
}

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

const padded = (length: number): number => Math.ceil(length / 4) * 4;

/** Puts the JSON and the numbers of a glTF into one file. */
export function glb(json: object, numbers: Uint8Array): Uint8Array<ArrayBuffer> {
  const text = new TextEncoder().encode(JSON.stringify(json));
  const [first, second] = [padded(text.length), padded(numbers.length)];
  const file = new Uint8Array(28 + first + second);
  const view = new DataView(file.buffer);
  [0x46_54_6c_67, 2, file.length, first, 0x4e_4f_53_4a].forEach((value, at) => {
    view.setUint32(at * 4, value, true);
  });
  file.fill(0x20, 20, 20 + first);
  file.set(text, 20);
  view.setUint32(20 + first, second, true);
  view.setUint32(24 + first, 0x00_4e_49_42, true);
  file.set(numbers, 28 + first);
  return file;
}

/** A windmill whose wheel turns once in eight seconds. */
export function windmill(): Uint8Array<ArrayBuffer> {
  const pieces: Uint8Array[] = [];
  const bufferViews: object[] = [];
  const accessors: object[] = [];
  let length = 0;
  const store = (
    data: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>,
    type: 'SCALAR' | 'VEC3' | 'VEC4',
    more: object = {},
  ): number => {
    const bytes = new Uint8Array(padded(data.byteLength));
    bytes.set(new Uint8Array(data.buffer));
    bufferViews.push({ buffer: 0, byteOffset: length, byteLength: data.byteLength });
    pieces.push(bytes);
    length += bytes.length;
    const wide = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type];
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: data instanceof Uint16Array ? 5123 : 5126,
      count: data.length / wide,
      type,
      ...more,
    });
    return accessors.length - 1;
  };
  const stored = new Map(
    Object.entries(SOLIDS).map(([name, { positions, normals, indices }]) => {
      const along = (axis: number): number[] => positions.filter((_, at) => at % 3 === axis);
      const ends = (pick: (...values: number[]) => number): number[] =>
        [0, 1, 2].map((axis) => pick(...along(axis).map(Math.fround)));
      return [
        name,
        {
          POSITION: store(new Float32Array(positions), 'VEC3', {
            min: ends(Math.min),
            max: ends(Math.max),
          }),
          NORMAL: store(new Float32Array(normals), 'VEC3'),
          indices: store(new Uint16Array(indices), 'SCALAR'),
        },
      ];
    }),
  );
  const colors = Object.keys(COLORS);
  const meshes: object[] = [];
  const nodes: object[] = [];
  const put = ({ solid, color, at, size }: Part): number => {
    const { indices, ...attributes } = stored.get(solid) ?? {};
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
  const numbers = new Uint8Array(length);
  let place = 0;
  for (const piece of pieces) {
    numbers.set(piece, place);
    place += piece.length;
  }
  return glb(
    {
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
      buffers: [{ byteLength: length }],
      bufferViews,
      accessors,
    },
    numbers,
  );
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
  for (const [at, size] of boxes)
    for (let first = 0; first < indices.length; first += 3) {
      const corners = indices.slice(first, first + 3);
      for (const axis of [0, 1, 2]) write(normals[(corners[0] ?? 0) * 3 + axis] ?? 0);
      for (const corner of corners)
        for (const axis of [0, 1, 2] as const)
          write((positions[corner * 3 + axis] ?? 0) * size[axis] + at[axis]);
      place += 2;
    }
  return file;
}

/** Points on a wave, as a scanner makes them: in PLY, each with its color. */
export function cloud(): Uint8Array<ArrayBuffer> {
  const points: string[] = [];
  for (let x = -30; x <= 30; x += 1)
    for (let z = -30; z <= 30; z += 1) {
      const y = 5 * Math.cos(Math.hypot(x, z) / 5);
      const part = (y + 5) / 10;
      const color = [Math.round(40 + 190 * part), Math.round(110 + 60 * part), 190];
      points.push([x, y.toFixed(2), z, ...color].join(' '));
    }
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
