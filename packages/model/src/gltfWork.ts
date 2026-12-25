/** What a glTF asks for before it is opened: how much there is to keep, to draw and to move. */
import { ModelError } from './engine';
import { isObject, listOf, type Gltf } from './gltf';
import { within } from './limits';
import { pixelsOf } from './pictures';
import { checkVrm } from './vrmWork';

type Json = Readonly<Record<string, unknown>>;

const jsonOf = (value: unknown): Json => (isObject(value) ? { ...value } : {});
const jsonsOf = (value: unknown): Json[] => listOf(value).map(jsonOf);
const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0);

/** A number of things. Left out it is `none`; what is there and is no such number is broken. */
function numberOf(value: unknown, none = 0): number {
  if (value === undefined) return none;
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return value;
  throw new ModelError('invalid', 'A number in the glTF makes no sense');
}

/**
 * What a list has at a place, if one is named. A place that is written as a text (`"0"`) is refused:
 * three.js would find what is there all the same.
 */
function pick<T>(list: readonly T[], place: unknown): T | undefined {
  if (place === undefined) return undefined;
  const found = list[numberOf(place)];
  if (found === undefined) throw new ModelError('invalid', 'The glTF names what is not there');
  return found;
}
const at = (list: readonly number[], place: unknown): number => pick(list, place) ?? 0;

const WIDTHS: Readonly<Record<string, number>> = { VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9 };
const SIZES: Readonly<Record<number, number>> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2 };

function checkMemory(gltf: Gltf, counts: readonly number[]): void {
  const accessors = jsonsOf(gltf.accessors).map(({ type, componentType }, i) => {
    const width = type === 'SCALAR' ? 1 : (WIDTHS[String(type)] ?? 16);
    return at(counts, i) * width * (SIZES[Number(componentType)] ?? 4);
  });
  const packed = jsonsOf(gltf.bufferViews).map((view) => {
    const extensions = jsonOf(view['extensions']);
    const own = jsonOf(
      extensions['EXT_meshopt_compression'] ?? extensions['KHR_meshopt_compression'],
    );
    return numberOf(own['count']) * numberOf(own['byteStride']);
  });
  within('bytes', sum(accessors) + sum(packed));
}

/** For each mesh, the corners that drawing it once takes, and in how many parts it is drawn. */
function meshesOf(gltf: Gltf, counts: readonly number[]): { corners: number; parts: number }[] {
  return jsonsOf(gltf.meshes).map((mesh) => {
    const primitives = jsonsOf(mesh['primitives']);
    const corners = primitives.map((primitive) => {
      const own = at(counts, jsonOf(primitive['attributes'])['POSITION']);
      // Each shape it can be bent into is worked out for each corner
      const shapes = 1 + listOf(primitive['targets']).length;
      return Math.max(own * shapes, at(counts, primitive['indices']));
    });
    return { corners: sum(corners), parts: primitives.length };
  });
}

/** Nodes are trees: one below two others, or below itself, would never be done with. */
function checkTrees(gltf: Gltf, nodes: readonly Json[]): void {
  const children = nodes.map((node) => listOf(node['children']).map((child) => numberOf(child)));
  const below = new Set(children.flat());
  if (below.size !== children.flat().length)
    throw new ModelError('invalid', 'A node is in two places');
  const walk = nodes.map((_, i) => i).filter((i) => !below.has(i));
  // It grows while it is walked
  // oxlint-disable-next-line no-restricted-syntax -- it grows while it is walked, which `forEach` does not follow
  for (const node of walk)
    (children[node] ?? []).forEach((child) => {
      walk.push(child);
    });
  if (walk.filter((node) => node < nodes.length).length !== nodes.length)
    throw new ModelError('invalid', 'A node is below itself');
  const scenes = jsonsOf(gltf.scenes);
  scenes.forEach((scene) => {
    const roots = listOf(scene['nodes']);
    if (new Set(roots).size !== roots.length || roots.some((root) => below.has(numberOf(root))))
      throw new ModelError('invalid', 'A scene has a node twice');
  });
  // Each scene is gone through on its own
  within('corners', scenes.length * nodes.length);
}

function checkDrawing(gltf: Gltf, counts: readonly number[]): void {
  const nodes = jsonsOf(gltf.nodes);
  within('parts', nodes.length);
  checkTrees(gltf, nodes);
  const meshes = meshesOf(gltf, counts);
  const bones = jsonsOf(gltf.skins).map((skin) => listOf(skin['joints']).length);
  let [corners, parts] = [0, 0];
  nodes.forEach((node) => {
    const mesh = pick(meshes, node['mesh']);
    const many = jsonOf(jsonOf(node['extensions'])['EXT_mesh_gpu_instancing'])['attributes'];
    const times = Object.values(jsonOf(many)).map((place) => at(counts, place));
    corners += (mesh?.corners ?? 0) * Math.max(1, ...times) + at(bones, node['skin']);
    parts += mesh?.parts ?? 0;
  });
  within('parts', parts);
  within('corners', corners);
}

function checkMoves(gltf: Gltf, counts: readonly number[]): void {
  let steps = 0;
  jsonsOf(gltf.animations).forEach((animation) => {
    const samplers = jsonsOf(animation['samplers']).map(
      ({ input, output }) => at(counts, input) + at(counts, output),
    );
    jsonsOf(animation['channels']).forEach(({ sampler }) => {
      steps += at(samplers, sampler);
    });
  });
  within('corners', steps);
}

const isData = (address: unknown): address is string =>
  typeof address === 'string' && /^data:/iu.test(address);

/** What a `data:` address holds. */
function insideOf(address: string): Uint8Array {
  const begin = address.indexOf(',') + 1;
  if (!/;base64$/iu.test(address.slice(0, begin - 1).slice(-20)))
    throw new ModelError('invalid', 'A file in an address is not in Base64');
  try {
    const text = atob(address.slice(begin));
    const bytes = new Uint8Array(text.length);
    // oxlint-disable-next-line no-restricted-syntax -- runs once for every byte of the file
    for (let i = 0; i < text.length; i += 1) bytes[i] = text.codePointAt(i) ?? 0;
    return bytes;
  } catch (error) {
    throw new ModelError('invalid', error);
  }
}

/** The bytes of a picture, or nothing for one that is in a file of its own. */
function picturesOf(gltf: Gltf): (image: Json) => Uint8Array | undefined {
  const [buffers, views] = [jsonsOf(gltf.buffers), jsonsOf(gltf.bufferViews)];
  const known = new Map<string, Uint8Array>();
  return ({ uri, bufferView }) => {
    // Where it has both, three.js takes the part of the file
    if (bufferView === undefined) return isData(uri) ? insideOf(uri) : undefined;
    const view = pick(views, bufferView) ?? {};
    // Its size would be known only after it is unpacked
    if (view['extensions'] !== undefined)
      throw new ModelError('invalid', 'A picture is packed once more');
    const address = pick(buffers, numberOf(view['buffer']))?.['uri'];
    // A file of its own comes from the site of the model, not from who made the model
    if (address !== undefined && !isData(address)) return undefined;
    const all = address === undefined ? gltf.body : (known.get(address) ?? insideOf(address));
    if (address !== undefined && all !== undefined) known.set(address, all);
    const start = numberOf(view['byteOffset']);
    return (all ?? new Uint8Array()).subarray(start, start + numberOf(view['byteLength']));
  };
}

function checkPictures(gltf: Gltf): void {
  const images = jsonsOf(gltf.images);
  // Before they are looked into
  within('parts', images.length * 100);
  const bytesOf = picturesOf(gltf);
  let pixels = 0;
  images.forEach((image) => {
    const bytes = bytesOf(image);
    if (bytes === undefined) return;
    const own = pixelsOf(bytes);
    if (own === undefined) throw new ModelError('invalid', 'A picture does not tell its size');
    pixels += own;
  });
  within('pixels', pixels);
}

/** Throws where a glTF asks for more than a page can give, or would never be done with. */
export function checkGltf(gltf: Gltf): void {
  const counts = jsonsOf(gltf.accessors).map(({ count }) => numberOf(count));
  checkMemory(gltf, counts);
  checkDrawing(gltf, counts);
  checkMoves(gltf, counts);
  checkPictures(gltf);
  checkVrm(gltf);
}
