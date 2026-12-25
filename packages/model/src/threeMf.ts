/** What a 3MF asks for before it is opened. It is a ZIP of XML, in which objects are made of objects. */
import { unzipSync } from 'three/addons/libs/fflate.module.js';

import { ModelError } from './engine';
import { within } from './limits';
import { pixelsOf } from './pictures';

type Work = { corners: number; parts: number };

/** `model/resources/object/mesh/triangles/triangle` and a few to spare. */
const DEEPEST = 12;
/** What a beam of a lattice and the balls at its ends are drawn with. */
const BEAM = 400;

// As three.js looks for them: what is found here must be what is opened there
const all = (node: ParentNode, name: string): Element[] => [...node.querySelectorAll(name)];
const wrong = (why: string): ModelError => new ModelError('invalid', why);

function treeOf(bytes: Uint8Array): Document {
  const text = new TextDecoder().decode(bytes);
  // Not allowed in a 3MF. It could give a name to a text, and to many of that text, and so on
  if (/<!(?:DOCTYPE|ENTITY)/iu.test(text)) throw wrong('The XML makes up names of its own');
  const tree = new DOMParser().parseFromString(text, 'application/xml');
  // An object in an object in an object would be read once for each of them
  let [node, depth]: [Element | null, number] = [tree.documentElement, 0];
  // oxlint-disable-next-line no-restricted-syntax -- walks without recursion: a file that is too deep must not overflow the stack
  while (node !== null) {
    if (depth > DEEPEST) throw wrong('The XML is too deep');
    if (node.firstElementChild !== null) {
      node = node.firstElementChild;
      depth += 1;
      continue;
    }
    // oxlint-disable-next-line no-restricted-syntax -- as above, back up to a node that has a next one
    while (node !== null && node.nextElementSibling === null) {
      node = node.parentElement;
      depth -= 1;
    }
    node = node?.nextElementSibling ?? null;
  }
  return tree;
}

type Objects = ReadonlyMap<string | null, Element>;

/**
 * What the objects of a file take, each with all that it is made of. `known` has those of the files
 * before it: like three.js, one that is there already is taken, whatever file it is from.
 */
function measure(objects: Objects, known: Map<string | null, Work>): void {
  const open = new Set<string | null>();
  const work = (id: string | null): Work => {
    const object = objects.get(id);
    if (object === undefined) throw wrong('An object is not there');
    if (open.has(id)) throw wrong('An object is made of itself');
    open.add(id);
    const own: Work = {
      corners: 3 * all(object, 'triangle').length + BEAM * all(object, 'beam').length,
      parts: 1,
    };
    all(object, 'component').forEach((component) => {
      const place = component.getAttribute('objectid');
      const { corners, parts } = known.get(place) ?? work(place);
      own.corners += corners;
      own.parts += parts;
    });
    open.delete(id);
    known.set(id, own);
    return own;
  };
  let parts = 0;
  // Each is put together, also one that is not used
  [...objects.keys()].forEach((id) => {
    parts += work(id).parts;
  });
  within('parts', parts);
}

/** The files with objects in the order of three.js: the main one last. */
function modelsIn(files: readonly string[]): string[] {
  const main = files.findLast((name) => /^3D\/[^/]*\.model$/u.test(name));
  const others = files.filter((name) => /^3D\/.*\/[^/]*\.model$/u.test(name));
  return main === undefined ? others : [...others, main];
}

/** Throws where a 3MF asks for more than a page can give, or would never be done with. */
export function check3mf(bytes: Uint8Array): void {
  let size = 0;
  // oxlint-disable-next-line node/no-sync -- as three.js does it right after; the size is known before
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      size += originalSize;
      within('unpacked', size);
      return name.startsWith('3D/');
    },
  });
  const known = new Map<string | null, Work>();
  const items: (string | null)[] = [];
  const named = new Set<string | null>();
  let textures = 0;
  modelsIn(Object.keys(files)).forEach((name) => {
    const tree = treeOf(files[name] ?? new Uint8Array());
    const resources = tree.querySelector('resources');
    const objects = resources === null ? [] : all(resources, 'object');
    measure(new Map(objects.map((object) => [object.getAttribute('id'), object])), known);
    items.push(...all(tree, 'item').map((item) => item.getAttribute('objectid')));
    all(tree, 'texture2d').forEach((texture) => {
      named.add(texture.getAttribute('path'));
    });
    textures += all(tree, 'texture2dgroup').length;
  });
  const placed = items.map((id) => known.get(id) ?? { corners: 0, parts: 0 });
  const sum = (what: keyof Work): number => placed.reduce((so, work) => so + work[what], 0);
  within('parts', sum('parts'));
  within('corners', sum('corners'));
  const pictures = Object.entries(files).filter(([name]) => /^3D\/Textures?\//u.test(name));
  const largest = pictures.map(([name, file]) => {
    const pixels = pixelsOf(file);
    // There may be other files beside the pictures
    if (pixels === undefined && named.has(`/${name}`))
      throw wrong('A picture does not tell its size');
    return pixels ?? 0;
  });
  within('pixels', textures * largest.reduce((most, each) => Math.max(most, each), 0));
}
