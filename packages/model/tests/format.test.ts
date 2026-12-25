/** Which format a file is, and what a glTF needs beside it. */
import { describe, expect, test } from 'bun:test';

import { glb } from '../../ui-catalog/stories/sampleGlb';
import { bracket, cloud, windmill } from '../../ui-catalog/stories/sampleModel';
import { formatOf, upOf } from '../src/format';
import { gltfOf, isBeside, partsOf, uses } from '../src/gltf';

const text = (value: string): Uint8Array => new TextEncoder().encode(value);

describe('the format', () => {
  test.each([
    ['glb', windmill()],
    ['stl', bracket()],
    ['ply', cloud()],
    ['gltf', text('\uFEFF  {"asset":{"version":"2.0"}}')],
    ['stl', text('solid part\n facet normal 0 0 1\n')],
    ['obj', text('# made by hand\nv 0 0 0\nv 1 0 0\n')],
    ['obj', text('mtllib chair.mtl\no Chair\n')],
    ['3mf', new Uint8Array([0x50, 0x4b, 3, 4, 0])],
  ] as const)('%s is told from the bytes', (format, bytes) => {
    expect(formatOf(bytes)).toBe(format);
  });
  test('a binary STL may begin with the word of the other kind', () => {
    const file = bracket();
    file.set(text('solid bracket'));
    expect(formatOf(file)).toBe('stl');
  });
  test('anything else is none', () => {
    expect(formatOf(new Uint8Array())).toBeUndefined();
    expect(formatOf(text('<!doctype html><title>Sign in</title>'))).toBeUndefined();
    expect(formatOf(new Uint8Array(200))).toBeUndefined();
  });
  test('programs for making things have z up', () => {
    expect([upOf('stl'), upOf('3mf'), upOf('glb'), upOf('obj')]).toEqual(['z', 'z', 'y', 'y']);
  });
});

describe('a glTF', () => {
  test('names the files it needs', () => {
    const gltf = {
      asset: { version: '2.0' },
      buffers: [{ uri: 'chair.bin' }, { uri: 'data:;base64,AA==' }, { byteLength: 4 }],
      images: [{ uri: 'wood.png' }, null, { uri: 4 }],
      extensionsUsed: ['KHR_draco_mesh_compression'],
    };
    [text(JSON.stringify(gltf)), glb(gltf, new Uint8Array(4))].forEach((bytes) => {
      const said = gltfOf(bytes);
      expect(partsOf(said)).toEqual(['chair.bin', 'wood.png']);
      expect(uses(said, 'KHR_draco_mesh_compression')).toBe(true);
      expect(uses(said, 'KHR_texture_basisu')).toBe(false);
    });
  });
  test('that is none is said to be invalid', () => {
    const old = windmill();
    old[4] = 1;
    [text('{'), text('[]'), text('{}'), windmill().subarray(0, 12), old].forEach((bytes) => {
      expect(() => gltfOf(bytes)).toThrow(expect.objectContaining({ kind: 'invalid' }));
    });
  });
  test('gets files from the site it came from, and from no other', () => {
    const base = 'https://example.com/models/chair.gltf';
    expect(isBeside('../wood.png', base)).toBe(true);
    expect(isBeside('data:,', undefined)).toBe(true);
    expect(isBeside('chair.bin', undefined)).toBe(false);
    expect(isBeside('https://other.example/pixel.png', base)).toBe(false);
    expect(isBeside('//other.example/pixel.png', base)).toBe(false);
    expect(isBeside('file:///etc/passwd', base)).toBe(false);
    expect(isBeside('https://[', base)).toBe(false);
  });
});
