/** Small avatars that were made to keep a page busy, and a large honest one. */
import { describe, expect, test } from 'bun:test';

import { gltfOf } from '../src/gltf';
import { checkVrm } from '../src/vrmWork';

type Node = { children?: number[]; mesh?: number; extensions?: object };
const many = <T>(count: number, make: (i: number) => T): T[] =>
  Array.from({ length: count }, (_, i) => make(i));
const check = (nodes: Node[], extensions: object, more: object = {}): void => {
  const json = { asset: { version: '2.0' }, nodes, extensions, ...more };
  checkVrm(gltfOf(new TextEncoder().encode(JSON.stringify(json))));
};
const refused = (kind: string, ...file: Parameters<typeof check>): void => {
  expect(() => check(...file)).toThrow(expect.objectContaining({ name: 'ModelError', kind }));
};
/** Bones one below the other, the first of them at a place of the list. */
const chain = (count: number, first = 0): Node[] =>
  many(count, (i) => (i < count - 1 ? { children: [first + i + 1] } : {}));
const star = (count: number): Node[] => [
  { children: many(count, (i) => i + 1) },
  ...many(count, () => ({})),
];
const springs = (own: object): object => ({ VRMC_vrm: {}, VRMC_springBone: own });
const row = (count: number, node: number): { joints: { node: number }[] } => ({
  joints: many(count, () => ({ node })),
});

describe('an avatar', () => {
  test('with much hair, and as many colliders as people give it, is let through', () => {
    const nodes = [
      { children: many(60, (i) => 1 + i * 10) },
      ...many(60, (i) => chain(10, 1 + i * 10)).flat(),
    ];
    const colliders = many(30, () => ({ node: 0 }));
    const colliderGroups = [{ colliders: many(30, (i) => i) }];
    const own = many(60, (i) => ({
      joints: many(10, (at) => ({ node: 1 + i * 10 + at })),
      colliderGroups: [0],
    }));
    expect(() => {
      check(nodes, springs({ springs: own, colliders, colliderGroups }));
    }).not.toThrow();
    const boneGroups = [{ bones: many(60, (i) => 1 + i * 10), colliderGroups: [0] }];
    const secondaryAnimation = {
      boneGroups,
      colliderGroups: [{ node: 0, colliders: many(30, () => ({})) }],
    };
    expect(() => {
      check(nodes, { VRM: { secondaryAnimation } });
    }).not.toThrow();
  });

  test.each<[string, Node[], object]>([
    [
      'a bone that swings often, with much below it',
      star(8000),
      springs({ springs: [row(50, 0)] }),
    ],
    ['a bone that swings very often', [{}], springs({ springs: [row(5000, 0)] })],
    [
      'colliders of no group on a bone that swings',
      [{}],
      springs({ springs: [row(50, 0)], colliders: many(8000, () => ({ node: 0 })) }),
    ],
    ['joints at the end of many bones', chain(3000), springs({ springs: [row(1000, 2999)] })],
    [
      'colliders at the end of many bones',
      [...chain(1000), {}],
      springs({
        springs: [{ ...row(50, 1000), colliderGroups: [0] }],
        colliders: many(200, () => ({ node: 999 })),
        colliderGroups: [{ colliders: many(200, (i) => i) }],
      }),
    ],
    [
      'bones that follow the end of many bones',
      [
        ...chain(1000),
        ...many(200, () => ({
          extensions: { VRMC_node_constraint: { constraint: { aim: { source: 999 } } } },
        })),
      ],
      { VRMC_vrm: {} },
    ],
    [
      'hair of VRM 0.x with colliders below it',
      [{}],
      {
        VRM: {
          secondaryAnimation: {
            boneGroups: [{ bones: many(20, () => 0) }],
            colliderGroups: [{ node: 0, colliders: many(8000, () => ({})) }],
          },
        },
      },
    ],
    ['very deep bones', chain(20_000), { VRMC_vrm: {} }],
  ])('with %s is too large', (_, nodes, extensions) => {
    refused('large', nodes, extensions);
  });

  test('whose faces bend many parts at once, or look for many materials, is too large', () => {
    const more = { meshes: [{ primitives: many(5000, () => ({})) }] };
    const bent = many(100, () => ({ node: 0, index: 0 }));
    const custom = { odd: { morphTargetBinds: bent } };
    refused('large', [{ mesh: 0 }], { VRMC_vrm: { expressions: { custom } } }, more);
    const older = (face: object): object => ({
      VRM: { blendShapeMaster: { blendShapeGroups: [face] } },
    });
    refused('large', [{ mesh: 0 }], older({ binds: many(100, () => ({ mesh: 0 })) }), more);
    refused('large', [{ mesh: 0 }], older({ materialValues: many(10, () => ({})) }), more);
  });

  test('that names a place by a text is damage', () => {
    refused('invalid', [{}], springs({ colliders: [{ node: '0' }] }));
    refused('invalid', [{}], springs({ springs: [{ joints: [{ node: '0' }] }] }));
    const VRMC_node_constraint = { constraint: { roll: { source: '0' } } };
    refused('invalid', [{ extensions: { VRMC_node_constraint } }], { VRMC_vrm: {} });
  });

  test('is all that this is about: other models may be as deep as they like', () => {
    expect(() => {
      check(chain(20_000), {});
    }).not.toThrow();
  });
});
