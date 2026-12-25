/**
 * The viewer for 3D models opens files that other people made. Whatever is in the bytes, telling what they
 * are comes to an end and never throws, and a glTF never names a file of another site as one to fetch.
 *
 *   formatOf('glTF' and then noise)                       → glb
 *   isBeside('https://other.example/a.png', the address)  → false
 */
import { expect } from 'bun:test';

import { constantFrom, string, tuple, uint8Array, webUrl } from 'fast-check';

import { formatOf } from '../../../packages/model/src/format';
import { isBeside } from '../../../packages/model/src/gltf';
import { oracle } from '../oracle';

const KNOWN = [undefined, 'glb', 'gltf', 'stl', 'obj', 'ply', '3mf'];
const letters = (text: string): number[] => [...new TextEncoder().encode(text)];

oracle({
  law: 'any bytes are one of the formats, or none',
  authority: 'docs/ui/model.md, "Formats"',
  inputs: tuple(
    constantFrom('', 'glTF', 'solid ', 'ply\n', '{', 'v 1 2 3\n', 'PK\u0003\u0004'),
    uint8Array({ maxLength: 300 }),
  ).map(([start, rest]) => new Uint8Array([...letters(start), ...rest])),
  edges: [
    new Uint8Array(),
    new Uint8Array(84),
    new Uint8Array(100).fill(0xff),
    new Uint8Array(letters('glT')),
  ],
  async check(bytes) {
    expect(KNOWN).toContain(formatOf(bytes));
    if (letters('glTF').every((byte, at) => bytes[at] === byte))
      expect(formatOf(bytes)).toBe('glb');
  },
});

const BASE = 'https://models.example/rooms/chair.gltf';
oracle({
  law: 'a file that a model names is fetched only from the site of the model',
  authority: 'docs/ui/model.md, "Models from other people"',
  inputs: tuple(
    constantFrom('', '//', '/', '../', 'https:', String.raw`\\`),
    string(),
    webUrl(),
  ).map(([start, middle, address]) => (start === '' ? address : `${start}${middle}${address}`)),
  edges: [
    '//other.example/a.png',
    String.raw`\\other.example\a`,
    'https://models.example@other.example/',
  ],
  async check(address) {
    if (!isBeside(address, BASE)) return;
    // What a browser would ask, and whom
    if (!/^(?:data|blob):/iu.test(address))
      expect(new URL(address, BASE).host).toBe('models.example');
  },
});
