/** What a VRM asks for in each picture, on top of its glTF: hair and clothes that swing, and the face. */
import { jsonOf } from './avatar';
import { ModelError } from './engine';
import { isObject, listOf, type Gltf } from './gltf';
import { within } from './limits';

const jsonsOf = (value: unknown): ReturnType<typeof jsonOf>[] => listOf(value).map(jsonOf);
const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0);

/** A list by its places, or things by their names: both are gone through alike. */
const jsonsIn = (value: unknown): ReturnType<typeof jsonOf>[] =>
  isObject(value) ? jsonsOf(Object.values(value)) : [];

/**
 * What the named ones of a list come to; the same one may be named often. Some exporters write -1 for
 * none. A place written as a text is refused: it would be found all the same.
 */
const heldIn = (sizes: readonly number[], named: unknown): number =>
  sum(
    listOf(named).map((place) => {
      if (typeof place !== 'number')
        throw new ModelError('invalid', 'A place in a list is no number');
      return sizes[place] ?? 0;
    }),
  );

/** How many nodes each node has below it, with itself. They are trees: `gltfWork.ts` has looked. */
function belowOf(gltf: Gltf): number[] {
  const children = jsonsOf(gltf.nodes).map((node) =>
    listOf(node['children']).filter((child) => typeof child === 'number'),
  );
  const isChild = new Set(children.flat());
  const walk = children.map((_, node) => node).filter((node) => !isChild.has(node));
  // It grows while it is walked
  for (const node of walk) for (const child of children[node] ?? []) walk.push(child);
  const sizes: number[] = children.map(() => 1);
  for (const node of walk.toReversed())
    sizes[node] = 1 + sum((children[node] ?? []).map((child) => sizes[child] ?? 0));
  return sizes;
}

/** Throws where moving the person once would be too much. The glTF itself has been checked before. */
export function checkVrm(gltf: Gltf): void {
  const { VRM: before, VRMC_vrm: now, VRMC_springBone: springs } = jsonOf(gltf.extensions);
  const nodes = listOf(gltf.nodes).length;

  // Every joint looks at every collider of its spring
  const { springs: chains, colliderGroups } = jsonOf(springs);
  const groups = jsonsOf(colliderGroups).map(({ colliders }) => listOf(colliders).length);
  const swinging = jsonsOf(chains).map(
    ({ joints, colliderGroups: named }) => listOf(joints).length * (1 + heldIn(groups, named)),
  );
  // In VRM 0.x a chain is everything below a bone
  const below = belowOf(gltf);
  const { boneGroups, colliderGroups: olderGroups } = jsonOf(jsonOf(before)['secondaryAnimation']);
  const olderSizes = jsonsOf(olderGroups).map(({ colliders }) => listOf(colliders).length);
  const older = jsonsOf(boneGroups).map(
    ({ bones, colliderGroups: named }) => heldIn(below, bones) * (1 + heldIn(olderSizes, named)),
  );
  within('steps', sum(swinging) + sum(older));

  // Each bend of a face is looked for in all of the model
  const { preset, custom } = jsonOf(jsonOf(now)['expressions']);
  const { blendShapeGroups } = jsonOf(jsonOf(before)['blendShapeMaster']);
  const bends = [...jsonsIn(preset), ...jsonsIn(custom), ...jsonsOf(blendShapeGroups)].flatMap(
    (face) =>
      [
        'morphTargetBinds',
        'materialColorBinds',
        'textureTransformBinds',
        'binds',
        'materialValues',
      ].map((name) => listOf(face[name]).length),
  );
  within('steps', sum(bends));
  within('corners', sum(bends) * nodes);
}
