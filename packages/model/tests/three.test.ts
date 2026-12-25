/**
 * The engine on three.js, as far as it goes without a graphics card: the files are read, measured,
 * pressed on and moved by the real three.js. Only what paints is stood in for; tests/browser.test.ts has that.
 */
import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test';
import { join } from 'node:path';

// oxlint-disable-next-line import/no-namespace -- all of it is passed on, but for what paints
import * as three from 'three';
import { zipSync } from 'three/addons/libs/fflate.module.js';

import { setupDom } from '../../../tests/dom';
import { glb } from '../../ui-catalog/stories/sampleGlb';
import { bracket, cloud, windmill } from '../../ui-catalog/stories/sampleModel';
import type {
  ModelEngine,
  ModelFormat,
  ModelInfo,
  ModelOpenOptions,
  ModelScene,
} from '../src/engine';
import { VIEWS } from '../src/orbit';

setupDom();

let hasCard = true;
const painted = mock((_scene: three.Scene, _camera: three.Camera) => undefined);
const lost = mock(() => undefined);
class Painter {
  toneMapping = 0;
  constructor() {
    if (!hasCard) throw new Error('no WebGL');
  }
  setPixelRatio = mock();
  setSize = mock();
  render = painted;
  dispose = mock();
  forceContextLoss = lost;
}
class Light {
  fromScene(): { texture: three.Texture; dispose: () => void } {
    return { texture: new three.Texture(), dispose: () => undefined };
  }
  dispose = mock();
}
const real = { ...three };
let threeEngine: ModelEngine;
beforeAll(async () => {
  await mock.module('three', () => ({ ...real, WebGLRenderer: Painter, PMREMGenerator: Light }));
  ({ threeEngine } = await import('../src/three'));
});
afterAll(async () => {
  await mock.module('three', () => real);
});

const text = (value: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(value);
const SIZE = { width: 400, height: 400, pixelRatio: 1 };
const open = (
  format: ModelFormat,
  bytes: Uint8Array<ArrayBuffer>,
  options: Partial<ModelOpenOptions> & { base?: string } = {},
): Promise<ModelScene> => {
  const { base, up = 'y', assets } = options;
  return threeEngine.open(
    document.createElement('canvas'),
    { format, bytes, base },
    { up, assets },
  );
};

const infoOf = async (...asked: Parameters<typeof open>): Promise<ModelInfo> => {
  const { info } = await open(...asked);
  return info;
};

/** A model for printing: one tetrahedron, in the ZIP of XML that 3MF is. */
const threeMf = (): Uint8Array<ArrayBuffer> => {
  const xml = '<?xml version="1.0" encoding="UTF-8"?>';
  const model = `${xml}<model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1" type="model"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="10" y="0" z="0"/><vertex x="0" y="20" z="0"/><vertex x="0" y="0" z="30"/></vertices><triangles><triangle v1="0" v2="2" v3="1"/><triangle v1="0" v2="1" v3="3"/><triangle v1="0" v2="3" v3="2"/><triangle v1="1" v2="2" v3="3"/></triangles></mesh></object></resources><build><item objectid="1"/></build></model>`;
  const rels = `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"/></Relationships>`;
  return new Uint8Array(zipSync({ '_rels/.rels': text(rels), '3D/3dmodel.model': text(model) }));
};

describe('each format', () => {
  test('GLB, with what moves in it', async () => {
    const { info } = await open('glb', windmill());
    expect(info).toMatchObject({ format: 'glb', triangles: 388, animations: ['Turn'] });
    expect(info.size[1]).toBeCloseTo(3.05);
  });
  test('STL, which has z up', async () => {
    const scene = await open('stl', bracket(), { up: 'z' });
    expect(scene.info).toMatchObject({ triangles: 36, points: 108 });
    // In the numbers of the file: its height is z
    expect(scene.info.size.map(Math.round)).toEqual([60, 40, 40]);
  });
  test('PLY: a cloud of points, and a surface', async () => {
    expect(await infoOf('ply', cloud())).toMatchObject({ triangles: 0, points: 3721 });
    const ply = `ply
format ascii 1.0
element vertex 3
property float x
property float y
property float z
element face 1
property list uchar int vertex_indices
end_header
0 0 0
1 0 0
0 1 0
3 0 1 2
`;
    expect(await infoOf('ply', text(ply))).toMatchObject({ triangles: 1, points: 3 });
  });
  test('OBJ', async () => {
    const obj = 'mtllib a.mtl\nv 0 0 0\nv 1 0 0\nv 0 1 0\nusemtl wood\nf 1 2 3\n';
    expect(await infoOf('obj', text(obj))).toMatchObject({ triangles: 1, size: [1, 1, 0] });
  });
  test('3MF', async () => {
    const { info } = await open('3mf', threeMf(), { up: 'z' });
    expect(info.triangles).toBe(4);
    expect(info.size.map(Math.round)).toEqual([10, 20, 30]);
  });
  test('glTF compressed with meshopt', async () => {
    const bytes = await Bun.file(join(import.meta.dir, 'files/meshopt.glb')).bytes();
    const { size } = await infoOf('glb', bytes);
    expect(size[1]).toBeCloseTo(3.05, 1);
  });
});

describe('the surface', () => {
  test('a press on the picture is a place in the numbers of the file, and the way back', async () => {
    // The plate of the bracket is 60 × 40 and 4 high, seen straight from above
    const scene = await open('stl', bracket(), { up: 'z' });
    scene.draw(VIEWS.top, SIZE);
    const point = scene.pointAt(260, 200);
    if (point === undefined) throw new Error('nothing there');
    const [x, y, z] = point;
    expect([x > 5, Math.abs(y) < 1, Math.abs(z - 4) < 0.01]).toEqual([true, true, true]);
    const place = scene.onScreen(point);
    expect([place.left, place.top].map(Math.round)).toEqual([260, 200]);
    expect(place.isOutside).toBe(false);
    expect(scene.isCovered(point)).toBe(false);
    // Looked at from there, it is in the middle of the picture
    scene.draw({ ...VIEWS.top, target: scene.targetOf(point) }, SIZE);
    const [left, top] = [scene.onScreen(point).left, scene.onScreen(point).top];
    expect([left, top].map(Math.round)).toEqual([200, 200]);
    // From below the plate is before it
    scene.draw(VIEWS.bottom, SIZE);
    expect(scene.isCovered(point)).toBe(true);
    // Out of the picture
    scene.draw({ ...VIEWS.top, distance: 0.05 }, SIZE);
    expect(scene.onScreen([25, 15, 4]).isOutside).toBe(true);
  });
  test('a place is on it, or in a newer file no longer', async () => {
    const scene = await open('stl', bracket(), { up: 'z' });
    scene.draw(VIEWS.corner, SIZE);
    // On the plate, whose top is at 4; then beside it and over it
    expect(scene.isOnModel([20, 0, 4])).toBe(true);
    expect(scene.isOnModel([20, 0, 20])).toBe(false);
    expect(scene.isOnModel([200, 0, 4])).toBe(false);
    const points = await open('ply', cloud());
    points.draw(VIEWS.top, SIZE);
    const one = points.pointAt(200, 200);
    expect(one !== undefined && points.isOnModel(one)).toBe(true);
    // Its parts move: where one is now says nothing
    const moving = await open('glb', windmill());
    expect(moving.isOnModel([99, 99, 99])).toBe(true);
  });
  test('beside the model there is none', async () => {
    const scene = await open('glb', windmill());
    scene.draw(VIEWS.front, SIZE);
    expect(scene.pointAt(2, 2)).toBeUndefined();
  });
});

test('an animation takes the parts along, and starts over at its end', async () => {
  const scene = await open('glb', windmill());
  scene.draw(VIEWS.front, SIZE);
  const wheel = (): number => {
    const found = painted.mock.lastCall?.[0].getObjectByName('Wheel');
    return found === undefined ? Number.NaN : found.rotation.z;
  };
  scene.pose('Turn', 1);
  const first = wheel();
  expect(first).toBeCloseTo(Math.PI / 4);
  scene.pose('Turn', 9);
  expect(wheel()).toBeCloseTo(first);
  scene.pose('Fly', 3);
  expect(wheel()).toBeCloseTo(first);
});

test('the edges alone, and all of it given back', async () => {
  const scene = await open('stl', bracket());
  scene.draw(VIEWS.front, SIZE);
  scene.setLines(true);
  const found: unknown[] = [];
  painted.mock.lastCall?.[0].traverse((part) => {
    if (part instanceof three.Mesh && part.material instanceof three.MeshStandardMaterial)
      found.push(part.material.wireframe);
  });
  expect(found).toEqual([true]);
  lost.mockClear();
  scene.close();
  expect(lost).toHaveBeenCalledTimes(1);
});

test('animations without a name, or with the same one, are told apart', async () => {
  const file = windmill();
  const length = new DataView(file.buffer).getUint32(12, true);
  // oxlint-disable-next-line typescript/no-unsafe-assignment -- the sample as written above
  const json: { animations: [object] } = JSON.parse(
    new TextDecoder().decode(file.subarray(20, 20 + length)),
  );
  const [turn] = json.animations;
  const { info } = await open(
    'glb',
    glb({ ...json, animations: [turn, turn, { ...turn, name: '' }] }, file.subarray(28 + length)),
  );
  expect(new Set(info.animations).size).toBe(3);
  expect(info.animations[0]).toBe('Turn');
});

test('only what shines has a room around it, which takes long to make', async () => {
  const rooms: boolean[] = [];
  const own = windmill();
  const start = 20 + new DataView(own.buffer).getUint32(12, true);
  const json = new TextDecoder().decode(own.subarray(20, start));
  // oxlint-disable-next-line no-restricted-syntax -- one after the other, to see which is which
  for (const metal of ['"metallicFactor":0', '"metallicFactor":1']) {
    // oxlint-disable-next-line typescript/no-unsafe-assignment -- the sample, with one number changed
    const changed: object = JSON.parse(json.replace('"metallicFactor":0', metal));
    // oxlint-disable-next-line eslint/no-await-in-loop -- one after the other, to see which is which
    const scene = await open('glb', glb(changed, own.subarray(start + 8)));
    scene.draw(VIEWS.corner, SIZE);
    rooms.push(painted.mock.lastCall?.[0].environment !== null);
    scene.close();
  }
  expect(rooms).toEqual([false, true]);
});

describe('what cannot be shown', () => {
  const gltf = (more: object): Uint8Array<ArrayBuffer> =>
    text(JSON.stringify({ asset: { version: '2.0' }, scenes: [{ nodes: [] }], ...more }));
  test.each([
    ['invalid', 'gltf', gltf({})],
    ['invalid', 'glb', windmill().slice(0, 4000)],
    ['invalid', '3mf', new Uint8Array([0x50, 0x4b, 3, 4])],
    ['parts', 'gltf', gltf({ buffers: [{ uri: 'chair.bin', byteLength: 4 }] })],
    ['parts', 'gltf', gltf({ images: [{ uri: 'https://other.example/pixel.png' }] })],
    ['compressed', 'gltf', gltf({ extensionsRequired: ['KHR_texture_basisu'] })],
    ['compressed', 'gltf', gltf({ extensionsUsed: ['KHR_draco_mesh_compression'] })],
  ] as const)('%s: %s', async (kind, format, bytes) => {
    await expect(open(format, bytes)).rejects.toMatchObject({ name: 'ModelError', kind });
  });
  test('a browser without 3D', async () => {
    hasCard = false;
    try {
      await expect(open('glb', windmill())).rejects.toMatchObject({ kind: 'engine' });
    } finally {
      hasCard = true;
    }
  });
});
