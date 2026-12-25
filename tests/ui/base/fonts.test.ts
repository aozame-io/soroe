import { afterAll, afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../../../src/build/static';
import { themes, themeToCssVars } from '../../../src/theming';

const out = await mkdtemp(join(tmpdir(), 'soroe-fonts-'));
afterAll(() => rm(out, { recursive: true, force: true }));

const own = ['FontFace', 'document'].map((k) => [k, Reflect.get(globalThis, k)] as const);
let added: { family: string; source: string }[] = [];

beforeEach(() => {
  added = [];
});
afterEach(() => {
  own.forEach(([name, value]) => {
    Reflect.set(globalThis, name, value);
  });
});

class FakeFontFace {
  readonly family: string;
  readonly source: string;
  constructor(family: string, source: string) {
    this.family = family;
    this.source = source;
  }
}

test('both fonts are added once, by the full URL of the file', async () => {
  const { addFonts } = await import('../../../src/client/fonts');
  Reflect.set(globalThis, 'FontFace', undefined);
  addFonts(); // no FontFace (a DOM made for tests): nothing happens
  Reflect.set(globalThis, 'FontFace', FakeFontFace);
  Reflect.set(globalThis, 'document', {
    baseURI: 'https://example.com/catalog/',
    fonts: { add: (face: FakeFontFace) => added.push(face) },
  });
  addFonts();
  addFonts();
  expect(added.map((face) => face.family)).toEqual(['Soroe Sans', 'Soroe Mono']);
  expect(added[0]?.source).toMatch(/^url\("\w+:\/\/.*soroe-sans.*"\) format\("woff2"\)$/u);
});

test('a static catalog brings each font as one file, and no stylesheet carries it', async () => {
  await buildStatic({
    cwd: join(import.meta.dir, '../../../examples/vanilla'),
    outDir: out,
    quiet: true,
  });
  const files = await Array.fromAsync(new Bun.Glob('assets/*').scan({ cwd: out }));
  expect(files.filter((f) => f.endsWith('.woff2'))).toHaveLength(2);
  const css = await Promise.all(
    files.filter((f) => f.endsWith('.css')).map((f) => Bun.file(join(out, f)).text()),
  );
  expect(css.join('')).not.toContain('@font-face');
});

test("a theme sets the fonts only when it has its own: Soroe's differ by language", () => {
  expect(themeToCssVars(themes.dark)).not.toHaveProperty(['--soroe-font']);
  const vars = themeToCssVars({ ...themes.dark, fontBase: 'Inter', fontCode: 'Menlo' });
  expect(vars['--soroe-font']).toBe('Inter');
  expect(vars['--soroe-font-mono']).toBe('Menlo');
});

test('the font of `themes` is the one of the design system', async () => {
  const css = await Bun.file(
    join(import.meta.dir, '../../../packages/ui/src/tokens/purpose.css'),
  ).text();
  const families = (text = ''): string[] =>
    text.split(',').map((f) => f.trim().replaceAll(/["']/gu, ''));
  const token = (name: string): string | undefined =>
    new RegExp(`${name}:(?<value>[^;]+);`, 'u').exec(css)?.groups?.['value'];
  expect(families(themes.light.fontBase)).toEqual(families(token('--soroe-font')));
  expect(families(themes.light.fontCode)).toEqual(families(token('--soroe-font-mono')));
});
