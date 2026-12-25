import { range } from './range';
/** What the sample models are made of: round and square solids, and the file (GLB) they are written to. */

export type Triple = readonly [number, number, number];
export type Solid = { positions: number[]; normals: number[]; indices: number[] };

const around = (angle: number, radius: number, y: number): Triple => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
];

/** A round solid, wide below and wide above by so much: a cylinder, or a cone with 0 above. */
export function round(below: number, above: number, sides: number): Solid {
  const solid: Solid = { positions: [], normals: [], indices: [] };
  const add = (position: Triple, normal: Triple): number => {
    solid.positions.push(...position);
    solid.normals.push(...normal);
    return solid.positions.length / 3 - 1;
  };
  range(0, sides).forEach((side) => {
    const [a, b] = [(side * 2 * Math.PI) / sides, ((side + 1) * 2 * Math.PI) / sides];
    const out = (angle: number): Triple => around(angle, 1, below - above);
    const wall = [
      add(around(a, below, 0), out(a)),
      add(around(b, below, 0), out(b)),
      add(around(b, above, 1), out(b)),
      add(around(a, above, 1), out(a)),
    ] as const;
    solid.indices.push(wall[0], wall[1], wall[2], wall[0], wall[2], wall[3]);
    (
      [
        [below, 0, -1],
        [above, 1, 1],
      ] as const
    ).forEach(([radius, y, up]) => {
      const middle = add([0, y, 0], [0, up, 0]);
      const [one, two] = [
        add(around(a, radius, y), [0, up, 0]),
        add(around(b, radius, y), [0, up, 0]),
      ];
      solid.indices.push(middle, ...(up === 1 ? [one, two] : [two, one]));
    });
  });
  return solid;
}

/** A box of 1 × 1 × 1 around the middle. */
export function box(): Solid {
  const solid: Solid = { positions: [], normals: [], indices: [] };
  [0, 1, 2].forEach((axis) => {
    [-0.5, 0.5].forEach((way) => {
      const first = solid.positions.length / 3;
      (
        [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ] as const
      ).forEach(([u, v]) => {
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
      });
      const turn = way > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      solid.indices.push(...turn.map((corner) => first + corner));
    });
  });
  return solid;
}

/** A ball of 1 across, around the middle. */
export function ball(rows: number, sides: number): Solid {
  const solid: Solid = { positions: [], normals: [], indices: [] };
  range(0, rows + 1).forEach((row) => {
    range(0, sides + 1).forEach((side) => {
      const up = (row * Math.PI) / rows - Math.PI / 2;
      const out = around((side * 2 * Math.PI) / sides, Math.cos(up), Math.sin(up));
      solid.normals.push(...out);
      solid.positions.push(...out.map((value) => value / 2));
      if (row === rows || side === sides) return;
      const first = row * (sides + 1) + side;
      const above = first + sides + 1;
      solid.indices.push(first, first + 1, above + 1, first, above + 1, above);
    });
  });
  return solid;
}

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

/** A place in the file for the numbers of a glTF, which are asked for by the place in `accessors`. */
export type Numbers = {
  store: (
    data: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>,
    type: 'SCALAR' | 'VEC3' | 'VEC4',
    more?: object,
  ) => number;
  /** The attributes of a solid, and its `indices`. */
  solid: (solid: Solid) => { POSITION: number; NORMAL: number; indices: number };
  /** The whole file, with the rest of its JSON. */
  file: (json: object) => Uint8Array<ArrayBuffer>;
};

/** The least and the most of each axis, which a glTF tells of its places. */
export function endsOf(positions: readonly number[]): { min: number[]; max: number[] } {
  const along = (axis: number): number[] =>
    positions.filter((_, at) => at % 3 === axis).map(Math.fround);
  return {
    min: [0, 1, 2].map((axis) => Math.min(...along(axis))),
    max: [0, 1, 2].map((axis) => Math.max(...along(axis))),
  };
}

export function numbersOfGlb(): Numbers {
  const pieces: Uint8Array[] = [];
  const bufferViews: object[] = [];
  const accessors: object[] = [];
  let length = 0;
  const store: Numbers['store'] = (data, type, more = {}) => {
    const bytes = new Uint8Array(padded(data.byteLength));
    bytes.set(new Uint8Array(data.buffer));
    bufferViews.push({ buffer: 0, byteOffset: length, byteLength: data.byteLength });
    pieces.push(bytes);
    length += bytes.length;
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: data instanceof Uint16Array ? 5123 : 5126,
      count: data.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type],
      type,
      ...more,
    });
    return accessors.length - 1;
  };
  return {
    store,
    solid: ({ positions, normals, indices }) => ({
      POSITION: store(new Float32Array(positions), 'VEC3', endsOf(positions)),
      NORMAL: store(new Float32Array(normals), 'VEC3'),
      indices: store(new Uint16Array(indices), 'SCALAR'),
    }),
    file(json) {
      const numbers = new Uint8Array(length);
      let place = 0;
      pieces.forEach((piece) => {
        numbers.set(piece, place);
        place += piece.length;
      });
      return glb({ ...json, buffers: [{ byteLength: length }], bufferViews, accessors }, numbers);
    },
  };
}
