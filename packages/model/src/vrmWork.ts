/** What a VRM asks for on top of its glTF: hair and clothes that swing, bones that follow others, and the face. */
import { avatarOf, jsonOf } from './avatar';
import { isObject, listOf, type Gltf } from './gltf';
import { within } from './limits';
import { heldIn, placeOf, sum, treeOf, type Tree } from './vrmTree';

type Json = ReturnType<typeof jsonOf>;
const jsonsOf = (value: unknown): Json[] => listOf(value).map(jsonOf);
/** A list by its places, or things by their names: both are gone through alike. */
const jsonsIn = (value: unknown): Json[] => (isObject(value) ? jsonsOf(Object.values(value)) : []);

/** Before it is shown, the person is moved so many times: see `vrm.ts`. What is done once may take as long. */
const ONCE = 40;
/** Bones that a person can have, for each of which the way from the root is gone. */
const BONES = 60;

/** `each`: for every picture. `once`: when it is opened. */
type Work = { each: number; once: number };
const total = (works: readonly Work[]): Work => ({
  each: sum(works.map(({ each }) => each)),
  once: sum(works.map(({ once }) => once)),
});

/** What is in the file for the work to be counted. */
type Body = {
  nodes: readonly Json[];
  tree: Tree;
  /** How many things are drawn at each node. */
  drawn: readonly number[];
  meshes: readonly number[];
};

/** Adds one to the count of a node that is there. */
function mark(counts: number[], node: number | undefined, by = 1): void {
  if (node !== undefined && counts[node] !== undefined) counts[node] += by;
}

/** One row of joints that swing together, or in VRM 0.x all that is below some bones. */
type Chain = { bones: readonly number[]; groups: unknown };

/**
 * For every joint three-vrm looks at each collider of its group and moves all that is below the bone. To put
 * the joints in order it goes from the root to the bone and to each of the colliders, and on the way through
 * all the joints that are at each node.
 */
function swinging(
  body: Body,
  chains: readonly Chain[],
  colliders: { at: readonly (number | undefined)[]; groups: readonly number[][] },
  isDeep: boolean,
): Work {
  const { nodes, tree, drawn } = body;
  // Colliders hang on their nodes, also those that are in no group
  const things = drawn.map((count) => count + 1);
  colliders.at.forEach((node) => {
    mark(things, node);
  });
  const joints = nodes.map(() => 0);
  chains.forEach(({ bones }) => {
    bones.forEach((bone) => {
      mark(joints, bone);
    });
  });

  const below = tree.below(things);
  const met = tree.above(isDeep ? tree.above(joints) : joints);
  const ways = tree.walks.map((walk, node) => walk + (met[node] ?? 0));
  const waysTo = colliders.groups.map((group) =>
    sum(group.map((collider) => ways[colliders.at[collider] ?? -1] ?? 0)),
  );
  const sizes = colliders.groups.map(({ length }) => length);
  // In VRM 0.x all that is below a bone is a joint too, with the colliders that hang there
  const count = isDeep ? below : nodes.map(() => 1);
  const moved = isDeep ? tree.below(below) : below;
  const gone = isDeep ? tree.below(ways.map((way, i) => way * (things[i] ?? 0))) : ways;

  return total([
    { each: sum(things), once: 0 },
    ...chains.map(({ bones, groups }) => {
      const many = heldIn(count, bones);
      return {
        each: many * (1 + heldIn(sizes, groups)) + heldIn(moved, bones),
        once: heldIn(gone, bones) + many * heldIn(waysTo, groups),
      };
    }),
  ]);
}

/** The hair and the clothes of VRM 1.0. */
function newerSprings(body: Body, extension: Json): Work {
  const { springs, colliders, colliderGroups } = extension;
  const chains = jsonsOf(springs).map(({ joints, colliderGroups: groups }) => ({
    bones: jsonsOf(joints).map(({ node }) => placeOf(node) ?? -1),
    groups,
  }));
  const at = jsonsOf(colliders).map(({ node }) => placeOf(node));
  const groups = jsonsOf(colliderGroups).map(({ colliders: named }) =>
    listOf(named).map((collider) => placeOf(collider) ?? -1),
  );
  return swinging(body, chains, { at, groups }, false);
}

/** Those of VRM 0.x, where a group has its colliders in it. */
function olderSprings(body: Body, extension: Json): Work {
  const { boneGroups, colliderGroups } = jsonOf(extension['secondaryAnimation']);
  const chains = jsonsOf(boneGroups).map(({ bones, colliderGroups: groups }) => ({
    bones: listOf(bones).map((bone) => placeOf(bone) ?? -1),
    groups,
  }));
  const at: (number | undefined)[] = [];
  const groups = jsonsOf(colliderGroups).map(({ node, colliders }) =>
    listOf(colliders).map(() => at.push(placeOf(node)) - 1),
  );
  return swinging(body, chains, { at, groups }, true);
}

/** Bones that follow others: for each, the ways from the root to both are gone for every picture. */
function following({ nodes, tree }: Body): Work {
  const each = nodes.map((node, at) => {
    const { constraint } = jsonOf(jsonOf(node['extensions'])['VRMC_node_constraint']);
    const sources = jsonsIn(constraint).map(({ source }) => placeOf(source));
    if (sources.length === 0) return 0;
    const longest = sources.reduce<number>(
      (most, source) => Math.max(most, tree.walks[source ?? -1] ?? 0),
      0,
    );
    return 2 * (longest + (tree.walks[at] ?? 0));
  });
  return { each: sum(each), once: 0 };
}

/** The faces: each bend of one is looked for in all of the model, and undone and done for every picture. */
function faces(body: Body, now: Json, before: Json): Work {
  const { nodes, tree, drawn, meshes } = body;
  const { preset, custom } = jsonOf(now['expressions']);
  const newer = [...jsonsIn(preset), ...jsonsIn(custom)];
  const older = jsonsOf(jsonOf(before['blendShapeMaster'])['blendShapeGroups']);
  const namedIn = (all: readonly Json[], list: string, name: string): number[] =>
    all.flatMap((face) => jsonsOf(face[list]).map((bend) => placeOf(bend[name]) ?? -1));
  const bends = namedIn(newer, 'morphTargetBinds', 'node');
  const olderBends = namedIn(older, 'binds', 'mesh');
  const paints = sum(
    newer.map(
      (face) =>
        listOf(face['materialColorBinds']).length + listOf(face['textureTransformBinds']).length,
    ),
  );
  const olderPaints = sum(older.map((face) => listOf(face['materialValues']).length));

  const inMesh = meshes.map(() => 0);
  nodes.forEach(({ mesh }, node) => {
    mark(inMesh, placeOf(mesh), drawn[node]);
  });
  const parts = sum(drawn);
  // To find the parts of a node, all that is below it is gone through
  const below = tree.below(drawn.map((count) => count + 1));
  const looked = nodes.length + sum(below.filter((_, node) => (drawn[node] ?? 0) > 0));
  within('corners', (bends.length + olderBends.length + paints) * looked);
  // Which of the materials it has already is asked for each
  within('corners', olderPaints * (nodes.length + parts * (1 + parts)));

  const { meshAnnotations } = jsonOf((isObject(now['firstPerson']) ? now : before)['firstPerson']);
  const hidden = listOf(meshAnnotations).length;
  return {
    each:
      newer.length +
      older.length +
      bends.length +
      olderBends.length +
      heldIn(drawn, bends) +
      heldIn(inMesh, olderBends) +
      (paints + olderPaints) * (1 + parts),
    once: looked + hidden * drawn.filter((count) => count > 0).length,
  };
}

/** Throws where moving the person would be too much. The glTF itself has been checked before. */
export function checkVrm(gltf: Gltf): void {
  if (avatarOf(gltf) === undefined) return;
  const extensions = jsonOf(gltf.extensions);
  const [now, before] = [jsonOf(extensions['VRMC_vrm']), jsonOf(extensions['VRM'])];
  const nodes = jsonsOf(gltf.nodes);
  const meshes = jsonsOf(gltf.meshes).map(({ primitives }) => listOf(primitives).length);
  const drawn = nodes.map(({ mesh }) => meshes[placeOf(mesh) ?? -1] ?? 0);
  const body: Body = { nodes, tree: treeOf(nodes), drawn, meshes };

  const longest = body.tree.walks.reduce((most, walk) => Math.max(most, walk), 0);
  const { each, once } = total([
    // The hips and the head are looked for from the root each time
    { each: 4 * longest, once: BONES * longest },
    newerSprings(body, jsonOf(extensions['VRMC_springBone'])),
    olderSprings(body, before),
    following(body),
    faces(body, now, before),
  ]);
  within('steps', each + once / ONCE);
}
