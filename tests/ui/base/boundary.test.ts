/** What the lint cannot see of the rules for the parts that Soroe's screens are made of (packages/ui). */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

const UI = join(import.meta.dir, '../../../packages/ui');
const read = async (folder: string, glob: string): Promise<[string, string][]> => {
  const cwd = join(UI, folder);
  const files = await Array.fromAsync(new Bun.Glob(glob).scan({ cwd }));
  return Promise.all(
    files.map(async (file) => [file, await Bun.file(join(cwd, file)).text()] as [string, string]),
  );
};
const code = await read('src', '**/*.ts');
const inJsx = await read('jsx', '*.{ts,tsx}');
const components = inJsx.filter(([file]) => file !== 'soroe.ts');

/** Without comments, which may show an example. */
const bare = (text: string): string =>
  text.replaceAll(/\/\*[\s\S]*?\*\//gu, '').replaceAll(/\/\/.*$/gmu, '');
/** What the files import, apart from what `allowed` lets through. */
const taken = (files: [string, string][], allowed: RegExp): string[] =>
  files.flatMap(([file, text]) =>
    [...text.matchAll(/from '(?<spec>[^']+)'/gu)]
      .map((m) => m.groups?.['spec'] ?? '')
      .filter((spec) => !allowed.test(spec))
      .map((spec) => `${file}: ${spec}`),
  );

test('imports only its own files and the drawings of the icons, and keeps nothing and loads nothing', () => {
  expect(code.length).toBeGreaterThan(10);
  expect(taken(code, /^(?:\.\/[\w.]+|#icons\/drawings(?:\/solid)?)$/u)).toEqual([]);
  const kept = code.filter(([, text]) =>
    /\b(?:localStorage|sessionStorage|fetch)\b/u.test(bare(text)),
  );
  expect(kept.map(([file]) => file)).toEqual([]);
});

test('the components take Preact only through #jsx, and the CSS and helpers from src/', () => {
  const parts = components.filter(([file]) => !file.startsWith('runtime.'));
  expect(parts.length).toBeGreaterThan(20);
  expect(
    taken(
      parts,
      /^(?:#jsx|#icons|#icons\/svg|#icon-names|\.\/\w+|\.\/\w+\.module\.css|\.\.\/src\/(?:badge|device(?:s|Shape|Tilt)|dom|errorArt|icons|keys|shareTags|toolbar|toolSelect|\w+\.module\.css))$/u,
    ),
  ).toEqual([]);
});

test.each([
  ['draw', /^(?:\.|\.\.\/page)\/\w+$/u],
  ['page', /^\.\/\w+$/u],
  ['picture', /^(?:\.\/\w+|modern-screenshot)$/u],
])('%s/ takes nothing else from outside of its folder', async (folder, allowed) => {
  const files = await read(folder, '**/*.ts');
  expect(files.length).toBeGreaterThan(1);
  expect(taken(files, allowed)).toEqual([]);
});

test('the components say how they are compiled, whatever the tsconfig of the project', () => {
  // Without the first, `"jsx": "react"` in the user's tsconfig still wins
  components
    .filter(([file]) => file.endsWith('.tsx'))
    .forEach(([file, text]) => {
      expect(text, file).toStartWith(
        '/** @jsxRuntime automatic */\n/** @jsxImportSource #jsx */\n',
      );
    });
});

/** Where a popup goes depends on where its button is, which only the script can measure. */
const MEASURED = /\.style\.(?:left|top|maxHeight) = `\$\{[^`]*\}px`/gu;

test('sets no colors or sizes from TypeScript', () => {
  const wrong = code.filter(([, text]) =>
    /#[\da-f]{3,8}\b|\brgba?\(|\bstyle\b\s*[:.]|\d(?:px|rem)\b/iu.test(
      bare(text).replaceAll(MEASURED, ''),
    ),
  );
  expect(wrong.map(([file]) => file)).toEqual([]);
});
