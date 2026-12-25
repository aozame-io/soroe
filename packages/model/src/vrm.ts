/** Brings the person in a VRM to life, with `@pixiv/three-vrm`, which the app hands over. */
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { isObject } from './gltf';

/** What is used of `@pixiv/three-vrm`. Its types are its own: an app without avatars does not have them. */
export type ModelVrm = { VRMLoaderPlugin: new (parser: never) => { name: string } };

/** The person: it moves only while it is told to. */
export type Living = {
  /** The names of the faces it can make, without those that it makes by itself. */
  expressions: readonly string[];
  /** Makes a face, or none. */
  express: (name: string | undefined) => void;
  /** Goes on by so many seconds. */
  live: (seconds: number) => void;
};

type Turned = { rotation: { x: number; y: number; z: number } };
type Vrm = {
  scene: { traverse: (does: (part: { frustumCulled: boolean }) => void) => void };
  humanoid: { getNormalizedBoneNode: (name: string) => Turned | null };
  expressionManager?: {
    expressionMap: Readonly<Record<string, unknown>>;
    setValue: (name: string, weight: number) => void;
  };
  update: (seconds: number) => void;
};
const isVrm = (value: unknown): value is Vrm =>
  isObject(value) && 'humanoid' in value && 'update' in value && 'scene' in value;

/** Eyes that close and look, and the mouth of speech, are not faces to choose. */
const OWN = /^(?:blink|look|(?:aa|ih|ou|ee|oh|neutral)$)/u;
/** Files show their people with arms stretched out. This far down they hang, in radians. */
const ARMS = 1.2;
/** Hair falls into its place in so many steps of a sixtieth of a second. */
const FALL = 40;

/** How far one blink is, so long after its start: down and up in a fifth of a second. */
const closing = (since: number): number => Math.max(0, 1 - Math.abs(since - 0.09) / 0.09);

/** How closed the eyes are at a time: every four seconds or so, and sometimes twice. */
export function blinkAt(seconds: number): number {
  const round = Math.floor(seconds / 4);
  // Not at the same moment of each round, but the same for each time: nothing here is left to chance
  const start = 1.5 + Math.sin(round * 12.9) * 1.2;
  const since = seconds - round * 4 - start;
  return round % 3 === 2 ? Math.max(closing(since), closing(since - 0.28)) : closing(since);
}

/** Lets a loader know of VRM. */
export function teach(loader: GLTFLoader, { VRMLoaderPlugin }: ModelVrm): void {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the type of three.js for it is not in ours
  loader.register((parser) => new VRMLoaderPlugin(parser as never));
}

/** The person in what the loader made, standing at ease; nothing where the file has none after all. */
export function bringToLife(made: unknown, isOlder: boolean): Living | undefined {
  if (!isVrm(made)) return undefined;
  const { humanoid, expressionManager: face } = made;
  const bone = (name: string): Turned['rotation'] =>
    humanoid.getNormalizedBoneNode(name)?.rotation ?? { x: 0, y: 0, z: 0 };
  const [chest, spine, head] = [bone('chest'), bone('spine'), bone('head')];
  const [left, right] = [bone('leftUpperArm'), bone('rightUpperArm')];
  // Those of VRM 0.x look the other way, and their left is on the other side
  const down = isOlder ? ARMS : -ARMS;
  // Bent far from where they were drawn, parts would else be taken for being out of the picture
  made.scene.traverse((part) => {
    part.frustumCulled = false;
  });
  let time = 0;
  let own: string | undefined;

  const pose = (): void => {
    const breath = Math.sin(time * 1.7);
    chest.x = breath * 0.015;
    spine.z = Math.sin(time * 0.6) * 0.012;
    head.y = Math.sin(time * 0.43) * 0.06;
    head.z = Math.sin(time * 0.31) * 0.03;
    left.z = down * (1 + breath * 0.01);
    right.z = -left.z;
    face?.setValue('blink', blinkAt(time));
  };
  pose();
  Array.from({ length: FALL }).forEach(() => {
    made.update(1 / 60);
  });

  return {
    expressions: Object.keys(face?.expressionMap ?? {}).filter((name) => !OWN.test(name)),
    express(name) {
      if (own !== undefined) face?.setValue(own, 0);
      own = name;
      if (own !== undefined) face?.setValue(own, 1);
      made.update(0);
    },
    live(seconds) {
      // After a while away: hair would fly off
      const step = Math.min(seconds, 0.1);
      time += step;
      pose();
      made.update(step);
    },
  };
}
