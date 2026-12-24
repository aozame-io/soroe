/** Small files that were made to keep a page busy, fill its memory or call other sites. */
import { describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- the engine hands all of it on
import * as three from 'three';
import { zipSync } from 'three/addons/libs/fflate.module.js';

import { setupDom } from '../../../tests/dom';
import { glb } from '../../ui-catalog/stories/sampleGlb';
import { bracket } from '../../ui-catalog/stories/sampleModel';
import type { ModelFormat } from '../src/engine';
import { loadInto, type Loaded } from '../src/threeLoaders';
import { png } from './pngHead';

setupDom();

const text = (value: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(value);
const load = (format: ModelFormat, bytes: Uint8Array<ArrayBuffer>): Promise<Loaded> =>
  loadInto(three, { bytes, format, base: undefined }, { up: 'y', assets: undefined });
const refused = async (kind: string, format: ModelFormat, bytes: Uint8Array<ArrayBuffer>) => {
  await expect(load(format, bytes)).rejects.toMatchObject({ name: 'ModelError', kind });
};
const many = <T>(count: number, make: (i: number) => T): T[] =>
  Array.from({ length: count }, (_, i) => make(i));

describe('a glTF', () => {
  const gltf = (more: object): Uint8Array<ArrayBuffer> =>
    text(JSON.stringify({ asset: { version: '2.0' }, scenes: [{ nodes: [0] }], ...more }));
  const triangles = (count: number): object => ({
    accessors: [{ componentType: 5126, count, type: 'VEC3' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  });
  const small = (value: string): string => `data:;base64,${text(value.padEnd(40)).toBase64()}`;
  const url = `data:image/png;base64,${png(30_000, 30_000).toBase64()}`;

  test.each([
    ['numbers without end', { ...triangles(1e9), nodes: [{ mesh: 0 }] }],
    ['one mesh in many places', { ...triangles(3e6), nodes: many(100, () => ({ mesh: 0 })) }],
    [
      'one mesh drawn many times at once',
      {
        ...triangles(3e6),
        nodes: [{ mesh: 0, extensions: { EXT_mesh_gpu_instancing: { attributes: { T: 0 } } } }],
      },
    ],
    [
      'one mesh with many shapes',
      {
        accessors: [{ componentType: 5126, count: 3e6, type: 'VEC3' }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 }, targets: many(50, () => ({})) }] }],
        nodes: [{ mesh: 0 }],
      },
    ],
    ['too many nodes', { nodes: many(100_001, () => ({})) }],
    [
      'every node in many scenes',
      { nodes: many(50_000, () => ({})), scenes: many(2000, () => ({})) },
    ],
    [
      'one row of moments moved to in many ways',
      {
        ...triangles(3e6),
        nodes: [{}],
        animations: [
          { samplers: [{ input: 0, output: 0 }], channels: many(100, () => ({ sampler: 0 })) },
        ],
      },
    ],
    [
      'a packed part that unpacks to gigabytes',
      {
        nodes: [{}],
        bufferViews: [{ extensions: { EXT_meshopt_compression: { count: 1e9, byteStride: 16 } } }],
      },
    ],
    ['a huge picture', { nodes: [{}], images: [{ uri: url }] }],
    ['very many pictures', { nodes: [{}], images: many(1001, () => ({ uri: 'data:,' })) }],
  ])('%s is too large', async (_, more) => {
    await refused('large', 'gltf', gltf(more));
  });

  test('a huge picture in the file itself, and in one written into the address', async () => {
    const [before, picture] = [new Uint8Array(5), png(30_000, 30_000)];
    const body = new Uint8Array([...before, ...picture]);
    const json = {
      asset: { version: '2.0' },
      scenes: [],
      images: [{ bufferView: 0, mimeType: 'image/png' }],
      bufferViews: [{ buffer: 0, byteOffset: 5, byteLength: 40 }],
      buffers: [{ byteLength: 45 }],
    };
    await refused('large', 'glb', glb(json, body));
    const uri = `data:application/octet-stream;base64,${body.toBase64()}`;
    await refused('large', 'gltf', gltf({ ...json, buffers: [{ uri, byteLength: 45 }] }));
    // Beside a small one in an address, which three.js does not look at
    const image = { ...json.images[0], uri: `data:;base64,${png(1, 1).toBase64()}` };
    await refused('large', 'glb', glb({ ...json, images: [image] }, body));
    // Packed once more: what is there is not the picture
    const extensions = { EXT_meshopt_compression: { buffer: 0, count: 1, byteStride: 4 } };
    const bufferViews = [{ ...json.bufferViews[0], extensions }];
    await refused('invalid', 'glb', glb({ ...json, bufferViews }, body));
  });

  test.each([
    ['below itself', { nodes: [{ children: [1] }, { children: [0] }] }],
    ['in two places', { nodes: [{ children: [2] }, { children: [2] }, {}] }],
    ['twice in a scene', { nodes: [{}], scenes: [{ nodes: [0, 0] }] }],
    ['at the root and below', { nodes: [{ children: [1] }, {}], scenes: [{ nodes: [0, 1] }] }],
    ['counted wrong', { nodes: [{}], accessors: [{ count: -1 }] }],
    ['with a mesh named by a text', { ...triangles(6e7), nodes: [{ mesh: '0' }] }],
    ['with a mesh that is not there', { nodes: [{ mesh: 3 }] }],
    [
      'with corners named by a text',
      {
        ...triangles(6e7),
        meshes: [{ primitives: [{ attributes: { POSITION: '0' } }] }],
        nodes: [{ mesh: 0 }],
      },
    ],
    ['with a list that is none', { nodes: { length: 1, 0: {} } }],
    ['with a picture in a part named by a text', { nodes: [{}], images: [{ bufferView: '0' }] }],
    ['with a picture of no known kind', { nodes: [{}], images: [{ uri: small('GIF89a') }] }],
    ['with a picture in plain letters', { nodes: [{}], images: [{ uri: 'data:image/png,abc' }] }],
    ['with a picture in broken Base64', { nodes: [{}], images: [{ uri: 'data:;base64,%%' }] }],
    ['counted in words', { nodes: [{}], accessors: [{ count: '9' }] }],
  ])('a node %s is damage', async (_, more) => {
    await refused('invalid', 'gltf', gltf(more));
  });

  /** The parts of a GLB, one after the other, and how long it says that it is. */
  const parts = (length: number | undefined, ...jsons: object[]): Uint8Array<ArrayBuffer> => {
    const each = jsons.flatMap((json) => {
      const own = text(JSON.stringify(json).padEnd(400));
      return [new Uint32Array([own.length, 0x4e_4f_53_4a]), own];
    });
    const size = each.reduce((sum, { byteLength }) => sum + byteLength, 12);
    const head = new Uint32Array([0x46_54_6c_67, 2, length ?? size]);
    const all = [head, ...each].map((part) => new Uint8Array(part.buffer));
    return new Uint8Array(Buffer.concat(all));
  };
  test('a second JSON, which would name other sites, is not opened', async () => {
    const own = { asset: { version: '2.0' }, scenes: [{ nodes: [] }] };
    const other = { ...own, images: [{ uri: 'https://other.example/seen.png' }] };
    await load('glb', parts(undefined, own));
    await refused('invalid', 'glb', parts(undefined, own, other));
    // The second one begins just before the end that the file tells
    await refused('invalid', 'glb', parts(12 + 408 + 1, own, other));
  });
});

describe('an STL', () => {
  test('of nothing but beginnings is damage, and soon found', async () => {
    await refused(
      'invalid',
      'stl',
      text(`solid a\nfacet vertex 1 ${'solid facet vertex '.repeat(2e5)}`),
    );
  });
  test('in text has the corners it names', async () => {
    const facet = `facet normal 0 0 1\n outer loop\n vertex 0 0 0\n vertex 1.5e1 0 0\n VERTEX 0 -2 0\n endloop\nendfacet\n`;
    const { object } = await load('stl', text(`solid my vertex test\n${facet}${facet}endsolid\n`));
    const size = new three.Box3().setFromObject(object).getSize(new three.Vector3());
    expect(size.toArray()).toEqual([15, 2, 0]);
    await refused('invalid', 'stl', text(`solid a\n${facet} vertex 1 2 3\n`));
  });
  test('in binary may begin with `solid` and have more behind it', async () => {
    const own = bracket();
    own.set(text('solid bracket'));
    const { object } = await load('stl', new Uint8Array([...own, 1, 2, 3]));
    const box = new three.Box3().setFromObject(object).getSize(new three.Vector3());
    expect(box.toArray().map(Math.round)).toEqual([60, 40, 40]);
  });
});

test('a PLY with billions of nothing, or without an end of its header, is damage', async () => {
  const ply = (...lines: string[]): Uint8Array<ArrayBuffer> =>
    text(['ply', 'format ascii 1.0', ...lines, ''].join('\n'));
  const nothing = 'element thing 4000000000';
  await refused('invalid', 'ply', ply(nothing, 'end_header'));
  await refused(
    'invalid',
    'ply',
    ply(nothing, 'element vertex 1', 'property float x', 'end_header'),
  );
  await refused('invalid', 'ply', ply('element vertex 1', 'property float x'));
});

describe('a 3MF', () => {
  const mf = (
    model: string,
    start = '',
    more: Record<string, Uint8Array> = {},
  ): Uint8Array<ArrayBuffer> => {
    const rels =
      '<Relationships><Relationship Id="r" Type="m" Target="/3D/a.model"/></Relationships>';
    return new Uint8Array(
      zipSync({
        '_rels/.rels': text(rels),
        '3D/a.model': text(`${start}<model>${model}</model>`),
        ...more,
      }),
    );
  };
  const mesh =
    '<mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh>';
  const objects = (...inside: string[]): string =>
    `<resources>${inside.map((own, i) => `<object id="${String(i)}">${own}</object>`).join('')}</resources><build><item objectid="${String(inside.length - 1)}"/></build>`;
  const of = (...ids: number[]): string =>
    `<components>${ids.map((id) => `<component objectid="${String(id)}"/>`).join('')}</components>`;

  test('of objects made of objects is opened', async () => {
    const { object } = await load('3mf', mf(objects(mesh, of(0, 0), of(1, 1))));
    let count = 0;
    object.traverse((part) => {
      if (part instanceof three.Mesh) count += 1;
    });
    expect(count).toBe(4);
  });
  test('that doubles forty times is too large', async () => {
    await refused('large', '3mf', mf(objects(mesh, ...many(40, (i) => of(i, i)))));
  });
  test('of an object made of itself, or of one that is not there, is damage', async () => {
    await refused('invalid', '3mf', mf(objects(of(1), of(0))));
    await refused('invalid', '3mf', mf(objects(of(7))));
  });
  test('with names for texts, or deeper than any, is damage', async () => {
    await refused('invalid', '3mf', mf(objects(mesh), '<!DOCTYPE m [<!ENTITY a "b">]>'));
    const deep = `${'<object id="1">'.repeat(20)}${mesh}${'</object>'.repeat(20)}`;
    await refused('invalid', '3mf', mf(`<resources>${deep}</resources><build/>`));
  });
  test('with a huge picture is too large, once it is used', async () => {
    const pictures = { '3D/Textures/a.png': png(30_000, 30_000), '3D/Textures/b.png': png(1, 1) };
    const group = '<resources><texture2dgroup id="9"/></resources>';
    await refused('large', '3mf', mf(group, '', pictures));
    await load('3mf', mf(objects(mesh), '', pictures));
    const other = { '3D/Textures/a.gif': text('GIF89a'.padEnd(40)) };
    const naming = '<resources><texture2d id="1" path="/3D/Textures/a.gif"/></resources>';
    await refused('invalid', '3mf', mf(naming, '', other));
    await load('3mf', mf(objects(mesh), '', other));
  });
  test('that unpacks to more than it may is too large', async () => {
    const file = zipSync({ '3D/a.model': new Uint8Array(2 ** 27 + 1) }, { level: 1 });
    expect(file.length).toBeLessThan(2e6);
    await refused('large', '3mf', new Uint8Array(file));
  });
});
