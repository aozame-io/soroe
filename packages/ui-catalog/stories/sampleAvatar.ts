/**
 * A small person in VRM 1.0, made here: the bones a VRM needs, a face with expressions and hair that
 * swings. Who made it and what it may be used for are examples too.
 */
import { ball, box, endsOf, numbersOfGlb, round, type Solid, type Triple } from './sampleGlb';

const COLORS = {
  skin: [0.95, 0.72, 0.58],
  hair: [0.2, 0.11, 0.3],
  shirt: [0.93, 0.93, 0.9],
  skirt: [0.12, 0.25, 0.5],
  dark: [0.08, 0.05, 0.1],
  mouth: [0.62, 0.12, 0.14],
} as const;
type Color = keyof typeof COLORS;

/** What is drawn at a bone: a solid, where its middle is, and how large it is. */
type Part = {
  solid: 'ball' | 'box' | 'skirt' | 'brow' | 'mouth';
  color: Color;
  at: Triple;
  size: Triple;
};
type Bone = { parent: string | undefined; at: Triple; parts: readonly Part[] };

const limb = (color: Color, at: Triple, size: Triple): Part => ({ solid: 'ball', color, at, size });

/** An arm or a leg is the same on both sides, but for the way it goes. */
function sideOf(side: 'left' | 'right'): Record<string, Bone> {
  // The left of who looks out of the picture
  const out = side === 'left' ? 1 : -1;
  return {
    [`${side}UpperArm`]: {
      parent: 'chest',
      at: [out * 0.12, 0.17, 0],
      parts: [limb('shirt', [out * 0.09, 0, 0], [0.24, 0.1, 0.1])],
    },
    [`${side}LowerArm`]: {
      parent: `${side}UpperArm`,
      at: [out * 0.19, 0, 0],
      parts: [limb('skin', [out * 0.09, 0, 0], [0.22, 0.065, 0.065])],
    },
    [`${side}Hand`]: {
      parent: `${side}LowerArm`,
      at: [out * 0.18, 0, 0],
      parts: [limb('skin', [out * 0.04, 0, 0], [0.11, 0.05, 0.08])],
    },
    [`${side}UpperLeg`]: {
      parent: 'hips',
      at: [out * 0.075, -0.05, 0],
      parts: [limb('skin', [0, -0.15, 0], [0.12, 0.38, 0.12])],
    },
    [`${side}LowerLeg`]: {
      parent: `${side}UpperLeg`,
      at: [0, -0.32, 0],
      parts: [limb('shirt', [0, -0.15, 0], [0.09, 0.36, 0.1])],
    },
    [`${side}Foot`]: {
      parent: `${side}LowerLeg`,
      at: [0, -0.31, 0],
      parts: [limb('dark', [0, -0.02, 0.04], [0.09, 0.08, 0.2])],
    },
    // Hair tied at the sides: three joints and an end
    [`${side}Hair1`]: {
      parent: 'head',
      at: [out * 0.16, 0.24, -0.04],
      parts: [limb('hair', [out * 0.02, -0.06, 0], [0.11, 0.18, 0.11])],
    },
    [`${side}Hair2`]: {
      parent: `${side}Hair1`,
      at: [out * 0.03, -0.13, 0],
      parts: [limb('hair', [0, -0.06, 0], [0.1, 0.18, 0.1])],
    },
    [`${side}Hair3`]: {
      parent: `${side}Hair2`,
      at: [0, -0.13, 0],
      parts: [limb('hair', [0, -0.06, 0], [0.075, 0.18, 0.075])],
    },
    [`${side}Hair4`]: { parent: `${side}Hair3`, at: [0, -0.14, 0], parts: [] },
  };
}

const BONES: Readonly<Record<string, Bone>> = {
  hips: {
    parent: undefined,
    at: [0, 0.74, 0],
    parts: [{ solid: 'skirt', color: 'skirt', at: [0, -0.14, 0], size: [0.36, 0.24, 0.3] }],
  },
  spine: {
    parent: 'hips',
    at: [0, 0.08, 0],
    parts: [limb('shirt', [0, 0.05, 0], [0.22, 0.24, 0.16])],
  },
  chest: {
    parent: 'spine',
    at: [0, 0.1, 0],
    parts: [limb('shirt', [0, 0.1, 0], [0.26, 0.28, 0.17])],
  },
  neck: {
    parent: 'chest',
    at: [0, 0.22, 0],
    parts: [limb('skin', [0, 0.02, 0], [0.08, 0.12, 0.08])],
  },
  head: {
    parent: 'neck',
    at: [0, 0.06, 0],
    parts: [
      limb('skin', [0, 0.16, 0], [0.32, 0.32, 0.3]),
      limb('hair', [0, 0.205, -0.03], [0.36, 0.32, 0.33]),
      limb('hair', [0, 0.28, 0.07], [0.28, 0.13, 0.2]),
    ],
  },
  ...sideOf('left'),
  ...sideOf('right'),
};

const FACE: readonly Part[] = [
  ...[-0.062, 0.062].flatMap((x): Part[] => [
    limb('dark', [x, 0.145, 0.137], [0.04, 0.062, 0.02]),
    { solid: 'brow', color: 'hair', at: [x, 0.2, 0.146], size: [Math.sign(x) * 0.055, 0.01, 0.01] },
  ]),
  { solid: 'mouth', color: 'mouth', at: [0, 0.075, 0.133], size: [0.055, 0.012, 0.012] },
];

type Bent = 'ball' | 'brow' | 'mouth';
/** Ways a solid of the face can be bent: how each place of it moves, in a box of 1 around the middle. */
type Bend = (place: Triple) => Triple;
const BENDS: Readonly<Record<Bent, readonly Bend[]>> = {
  // An eye that closes
  ball: [([, y]) => [0, y * -0.88, 0]],
  // Down at the nose, up at the nose, and higher
  brow: [([x]) => [0, x * 1.4, 0], ([x]) => [0, x * -1.4, 0], () => [0, 2, 0]],
  // The corners up, the corners down, and open
  mouth: [
    ([x]) => [x * 0.4, x * x * 7 - 0.7, 0],
    ([x]) => [0, x * x * -6 + 0.6, 0],
    ([x, y]) => [x * -0.5, y * 2.6, 0],
  ],
};
const EXPRESSIONS: Readonly<Record<string, readonly (readonly [Bent, number])[]>> = {
  blink: [['ball', 0]],
  happy: [['mouth', 0]],
  angry: [
    ['brow', 0],
    ['mouth', 1],
  ],
  sad: [
    ['brow', 1],
    ['mouth', 1],
  ],
  surprised: [
    ['brow', 2],
    ['mouth', 2],
  ],
};

/** A bar with corners along its length, so that it can be bent. */
function bar(): Solid {
  const pieces = Array.from({ length: 10 }, (_, piece): Solid => {
    const { positions, normals, indices } = box();
    const x = (piece + 0.5) / 10 - 0.5;
    return {
      normals,
      indices,
      positions: positions.map((v, at) => (at % 3 === 0 ? v / 10 + x : v)),
    };
  });
  return {
    positions: pieces.flatMap(({ positions }) => positions),
    normals: pieces.flatMap(({ normals }) => normals),
    indices: pieces.flatMap(({ indices }, at) =>
      indices.map((corner) => corner + (at * (pieces[0]?.positions.length ?? 0)) / 3),
    ),
  };
}

const HAIR = ['Hair1', 'Hair2', 'Hair3', 'Hair4'];

export function avatar(): Uint8Array<ArrayBuffer> {
  const { store, solid, file } = numbersOfGlb();
  const shapes: Record<Part['solid'], Solid> = {
    ball: ball(12, 20),
    box: box(),
    brow: bar(),
    mouth: bar(),
    skirt: round(0.5, 0.3, 24),
  };
  const stored = new Map(Object.entries(shapes).map(([name, shape]) => [name, solid(shape)]));
  const bent = (name: Bent): object[] =>
    BENDS[name].map((bend) => {
      const { positions } = shapes[name];
      const moved = positions.flatMap((x, at) =>
        at % 3 === 0 ? bend([x, positions[at + 1] ?? 0, positions[at + 2] ?? 0]) : [],
      );
      return { POSITION: store(new Float32Array(moved), 'VEC3', endsOf(moved)) };
    });
  const bends = new Map<Part['solid'], object[]>([
    ['ball', bent('ball')],
    ['brow', bent('brow')],
    ['mouth', bent('mouth')],
  ]);
  const colors = Object.keys(COLORS);
  const meshes: object[] = [];
  const nodes: { name?: string; children?: number[]; [key: string]: unknown }[] = [];
  const put = ({ solid: shape, color, at, size }: Part, targets?: object[]): number => {
    const { indices, ...attributes } = stored.get(shape) ?? {};
    const material = colors.indexOf(color);
    meshes.push({
      primitives: [{ attributes, indices, material, ...(targets && { targets }) }],
    });
    nodes.push({ mesh: meshes.length - 1, translation: at, scale: size });
    return nodes.length - 1;
  };
  const places = new Map<string, number>();
  Object.entries(BONES).forEach(([name, { parent, at, parts }]) => {
    const children = parts.map((part) => put(part));
    nodes.push({ name, translation: at, children });
    places.set(name, nodes.length - 1);
    const above = nodes[places.get(parent ?? '') ?? -1];
    above?.children?.push(nodes.length - 1);
  });
  const face = FACE.map((part) => [part.solid, put(part, bends.get(part.solid))] as const);
  nodes[places.get('head') ?? -1]?.children?.push(...face.map(([, node]) => node));
  const node = (name: string): number => places.get(name) ?? -1;

  return file({
    asset: { version: '2.0' },
    extensionsUsed: ['VRMC_vrm', 'VRMC_springBone', 'VRMC_materials_mtoon'],
    scene: 0,
    scenes: [{ nodes: [node('hips')] }],
    nodes,
    meshes,
    materials: Object.values(COLORS).map((color) => ({
      pbrMetallicRoughness: {
        baseColorFactor: [...color, 1],
        metallicFactor: 0,
        roughnessFactor: 0.9,
      },
      extensions: {
        VRMC_materials_mtoon: {
          specVersion: '1.0',
          shadeColorFactor: color.map((value) => value * 0.72),
          shadingToonyFactor: 0.9,
          shadingShiftFactor: -0.05,
        },
      },
    })),
    extensions: {
      VRMC_vrm: {
        specVersion: '1.0',
        meta: {
          name: 'Mina',
          version: '1.0',
          authors: ['Soroe'],
          licenseUrl: 'https://vrm.dev/licenses/1.0/',
          avatarPermission: 'everyone',
          commercialUsage: 'corporation',
          creditNotation: 'unnecessary',
          allowRedistribution: true,
          modification: 'allowModificationRedistribution',
        },
        humanoid: {
          humanBones: Object.fromEntries(
            Object.keys(BONES)
              .filter((name) => !name.includes('Hair'))
              .map((name) => [name, { node: node(name) }]),
          ),
        },
        expressions: {
          preset: Object.fromEntries(
            Object.entries(EXPRESSIONS).map(([name, ways]) => [
              name,
              {
                morphTargetBinds: face.flatMap(([shape, place]) =>
                  ways
                    .filter(([own]) => own === shape)
                    .map(([, index]) => ({ node: place, index, weight: 1 })),
                ),
              },
            ]),
          ),
        },
      },
      VRMC_springBone: {
        specVersion: '1.0',
        springs: ['left', 'right'].map((side) => ({
          name: `${side} hair`,
          joints: HAIR.map((joint) => ({
            node: node(`${side}${joint}`),
            hitRadius: 0.03,
            stiffness: 0.6,
            gravityPower: 0.3,
            dragForce: 0.3,
          })),
        })),
      },
    },
  });
}
