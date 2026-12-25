/** The scripts of the package in as few files as they need (fold.ts), and which are for the browser. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildUi, FRAMEWORKS } from '../build';
import { fold } from '../fold';

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-ui-fold-'));
  await buildUi(dir);
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const given = new Map([
  ['a.js', 'import"./chunk-none.js";import{A2}from"./chunk-a.js";export{A2 as A};'],
  ['b.js', 'import{B}from"./chunk-b.js";export{B};'],
  ['chunk-a.js', 'import"./chunk-none.js";import{B}from"./chunk-b.js";var A2=()=>B;export{A2};'],
  ['chunk-b.js', 'var B=1;export{B};'],
  ['chunk-none.js', ''],
  ['alone.js', 'import{B}from"./chunk-b.js";export{B};'],
]);

test('the code goes to the file with the name, and what nothing loads goes away', () => {
  const folded = fold(given, ['a.js', 'b.js'], () => false);
  expect([...folded.keys()].toSorted()).toEqual(['a.js', 'b.js']);
  expect(folded.get('a.js')).toBe(
    'import{B}from"./b.js";var A2=()=>B;export{A2};export{A2 as A};\n',
  );
  // Its name is exported already: a second time is an error
  expect(folded.get('b.js')).toBe('var B=1;export{B};');
});

test('what a plain function loads too stays out of a file for the browser', () => {
  const folded = fold(given, ['a.js', 'b.js'], (name) => name === 'b.js');
  expect(folded.get('a.js')).toContain('from"./chunk-b.js"');
  expect(folded.get('b.js')).toBe('import{B}from"./chunk-b.js";export{B};');
});

test('every component of React is for the browser, and a function for a server loads none', async () => {
  const text = (name: string): Promise<string> => Bun.file(join(dir, 'react', name)).text();
  const from = (js: string): string[] =>
    [...js.matchAll(/from ?["']\.\/(?<file>[^"']+)["']/gu)].map(
      ({ groups }) => groups?.['file'] ?? '',
    );
  const all = await text('index.js');
  const index = all.split('\n').filter((line) => line !== '');
  // The tags and the picture of a shared link are made on the server: they have no hooks and no handlers
  const onServer = ['shareHead.js', 'shareImage.js', 'shareTags.js'];
  const components = index
    .filter((line) => /[{ ][A-Z][a-z]/u.test(line))
    .flatMap(from)
    .filter((file) => !onServer.includes(file));
  // Also the ones that lib/index….ts passes on
  expect(components).toContain('imageCrop.js');
  const texts = await Promise.all(components.map(text));
  expect(components.filter((_, i) => !(texts[i] ?? '').startsWith("'use client';"))).toEqual([]);
  const loaded = new Set(['dates.js', ...onServer]);
  // oxlint-disable-next-line no-restricted-syntax -- 読んだファイルから、次に読むものが分かる
  for (const name of loaded) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const js = await text(name);
    expect(js, name).not.toContain('use client');
    from(js).forEach((next) => {
      loaded.add(next);
    });
  }
});

test('no file is empty', async () => {
  const names = await Array.fromAsync(new Bun.Glob('*/*.js').scan({ cwd: dir }));
  FRAMEWORKS.forEach((framework) => {
    expect(names).toContain(`${framework}/button.js`);
  });
  expect(names.filter((name) => Bun.file(join(dir, name)).size === 0)).toEqual([]);
});
