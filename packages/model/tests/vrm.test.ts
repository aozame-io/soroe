/** The person in a VRM, read and moved by the real three.js and the real `@pixiv/three-vrm`. */
import { describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- the engine hands all of it on
import * as three from 'three';

import { setupDom } from '../../../tests/dom';
import { avatar } from '../../ui-catalog/stories/sampleAvatar';
import { glb } from '../../ui-catalog/stories/sampleGlb';
import { avatarOf } from '../src/avatar';
import type { ModelOpenOptions } from '../src/engine';
import { gltfOf } from '../src/gltf';
import { loadInto, type Loaded } from '../src/threeLoaders';
import { blinkAt, bringToLife } from '../src/vrm';
import { avatarLines, enAvatar } from '../src/wordsAvatar';

setupDom();

type Json = Record<string, unknown> & { nodes: { name?: string; children?: number[] }[] };
const NEW = avatar();
const { body = new Uint8Array() } = gltfOf(NEW);
const jsonIn = (file: Uint8Array): Json => {
  const length = new DataView(file.buffer).getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + length))) as Json;
};
const json = jsonIn(NEW);
const nodeOf = (name: string): number => json.nodes.findIndex((node) => node.name === name);

const withParts = (extensions: object): Uint8Array<ArrayBuffer> =>
  glb({ ...json, extensionsUsed: Object.keys(extensions), extensions }, body);
/** The same person as VRM 0.x has it, who looks the other way: what was the left arm is the right one. */
const mirrored = (name: string): string =>
  name.replace(/^(?:left|right)/u, (side) => (side === 'left' ? 'right' : 'left'));
const OLD = {
  meta: {
    title: 'Mina',
    author: 'Soroe',
    allowedUserName: 'Everyone',
    violentUssageName: 'Disallow',
    sexualUssageName: 'Disallow',
    commercialUssageName: 'Allow',
    licenseName: 'CC_BY',
  },
  humanoid: {
    humanBones: json.nodes.flatMap(({ name }, node) =>
      name === undefined || name.includes('Hair') ? [] : [{ bone: mirrored(name), node }],
    ),
  },
  blendShapeMaster: {
    blendShapeGroups: [{ name: 'Joy', presetName: 'joy', binds: [] }],
  },
  secondaryAnimation: {
    boneGroups: [{ bones: [nodeOf('leftHair1')], colliderGroups: [0] }],
    colliderGroups: [{ node: nodeOf('head'), colliders: [{ radius: 0.1 }] }],
  },
  materialProperties: [],
};

const load = (
  bytes: Uint8Array<ArrayBuffer>,
  vrm: ModelOpenOptions['vrm'] = () => import('@pixiv/three-vrm'),
): Promise<Loaded> =>
  loadInto(three, { bytes, format: 'glb' }, { up: 'y', assets: undefined, vrm });
/** Where a node of the file is, in the world. */
const placeOf = ({ object }: Loaded, name: string): three.Vector3 => {
  object.updateMatrixWorld(true);
  return object.getObjectByName(name)?.getWorldPosition(new three.Vector3()) ?? new three.Vector3();
};

describe('the person in a VRM', () => {
  test('stands with the arms down, breathes and makes faces', async () => {
    const loaded = await load(NEW);
    const { living } = loaded;
    expect(living?.expressions).toEqual(['happy', 'angry', 'sad', 'surprised']);
    const [hand, shoulder] = [placeOf(loaded, 'leftHand'), placeOf(loaded, 'leftUpperArm')];
    expect(hand.y).toBeLessThan(shoulder.y - 0.3);
    expect(hand.x).toBeGreaterThan(shoulder.x);

    const before = placeOf(loaded, 'leftHair4');
    Array.from({ length: 60 }).forEach(() => {
      living?.live(1 / 60);
    });
    expect(placeOf(loaded, 'leftHair4').distanceTo(before)).toBeGreaterThan(0.0001);

    const bent = (): number[] => {
      const all: number[] = [];
      loaded.object.traverse((part) => {
        if (part instanceof three.Mesh) all.push(...(part.morphTargetInfluences ?? []));
      });
      return all;
    };
    living?.express('happy');
    expect(Math.max(...bent())).toBe(1);
    living?.express(undefined);
    expect(Math.max(...bent())).toBeLessThan(1);
  });

  test('of VRM 0.x looks to the front too, with its own names for the faces', async () => {
    const loaded = await load(withParts({ VRM: OLD }));
    expect(loaded.object.rotation.y).toBe(Math.PI);
    expect(loaded.living?.expressions).toEqual(['happy']);
    const [hand, shoulder] = [placeOf(loaded, 'leftHand'), placeOf(loaded, 'leftUpperArm')];
    expect(hand.y).toBeLessThan(shoulder.y);
  });

  test('stands as in the file where the app hands nothing over', async () => {
    const loaded = await loadInto(
      three,
      { bytes: NEW, format: 'glb' },
      { up: 'y', assets: undefined },
    );
    expect(loaded.living).toBeUndefined();
    expect(loaded.avatar?.name).toBe('Mina');
    expect(placeOf(loaded, 'leftHand').y).toBeCloseTo(placeOf(loaded, 'leftUpperArm').y);
  });

  test('that cannot be brought to life because its library did not come', async () => {
    const lost = load(NEW, () => Promise.reject(new Error('offline')));
    await expect(lost).rejects.toMatchObject({ name: 'ModelError', kind: 'engine' });
    expect(bringToLife(undefined, false)).toBeUndefined();
  });

  test('is refused when moving it would take too long', async () => {
    const many = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);
    const { VRMC_vrm } = json['extensions'] as { VRMC_vrm: object };
    const hair = {
      springs: [{ joints: many(1000, { node: 0 }), colliderGroups: many(10, 0) }],
      colliderGroups: [{ colliders: many(100, 0) }],
    };
    const face = {
      expressions: { custom: { odd: { morphTargetBinds: many(200_000, {}) } } },
    };
    const older = {
      ...OLD,
      secondaryAnimation: {
        boneGroups: [{ bones: many(5000, nodeOf('hips')), colliderGroups: [] }],
      },
    };
    const refused = [
      withParts({ VRMC_vrm, VRMC_springBone: hair }),
      withParts({ VRMC_vrm: { ...VRMC_vrm, ...face } }),
      withParts({ VRM: older }),
    ];
    // oxlint-disable-next-line no-restricted-syntax -- one after the other
    for (const file of refused)
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect(load(file)).rejects.toMatchObject({ kind: 'large' });

    // Places written as texts, which would be found all the same
    const bones = { boneGroups: [{ bones: ['0'], colliderGroups: [] }] };
    const texts = withParts({ VRM: { ...OLD, secondaryAnimation: bones } });
    await expect(load(texts)).rejects.toMatchObject({ kind: 'invalid' });
  });
});

test('blinks are short, and some are double', () => {
  const times = Array.from({ length: 12 * 60 }, (_, frame) => blinkAt(frame / 60));
  expect(times.every((closed) => closed >= 0 && closed <= 1)).toBe(true);
  const starts = times.filter((closed, at) => closed > 0 && (times[at - 1] ?? 0) === 0);
  // Three rounds of four seconds, the last one with two
  expect(starts).toHaveLength(4);
  expect(times.filter((closed) => closed > 0).length).toBeLessThan(60);
});

describe('what the file says of the person', () => {
  const said = (extensions: object): string[] => {
    const found = avatarOf(gltfOf(withParts(extensions)));
    return found === undefined
      ? []
      : avatarLines(found, enAvatar).map(({ name, value }) => `${name}: ${value}`);
  };

  test('in VRM 1.0, where silence means no', () => {
    expect(said({ VRMC_vrm: { meta: { name: 'Mina', authors: ['Ada', 'Aoi', 3] } } })).toEqual([
      'Name: Mina',
      'Made by: Ada, Aoi',
      'Who may use it: Only its author',
      'Commercial use: Not allowed',
      'Changing it: Not allowed',
      'Passing it on: Not allowed',
      'Naming the author: Needed',
      'Violent content: Not allowed',
      'Sexual content: Not allowed',
      'Political or religious content: Not allowed',
      'Antisocial or hateful content: Not allowed',
    ]);
  });

  test('in VRM 0.x, where silence says nothing', () => {
    expect(said({ VRM: OLD })).toEqual([
      'Name: Mina',
      'Made by: Soroe',
      'Who may use it: Everyone',
      'Commercial use: Allowed',
      'Violent content: Not allowed',
      'Sexual content: Not allowed',
      'License: CC BY',
    ]);
    expect(said({ VRM: { meta: { licenseName: 'Redistribution_Prohibited' } } })).toEqual([
      'Passing it on: Not allowed',
    ]);
    // The name of something that every object has is no answer
    expect(said({ VRM: { meta: { allowedUserName: 'constructor' } } })).toEqual([]);
  });

  test('and nothing in another glTF', () => {
    expect(said({ KHR_lights_punctual: {} })).toEqual([]);
  });
});
