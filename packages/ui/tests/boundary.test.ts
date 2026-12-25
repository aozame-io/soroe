/** What Stylelint cannot see of the design system's rules (../../ui-catalog/dom/docs/Rules.mdx). */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

const src = join(import.meta.dir, '../src');
const read = async (glob: string): Promise<Map<string, string>> => {
  const files = await Array.fromAsync(new Bun.Glob(glob).scan({ cwd: src }));
  return new Map(
    await Promise.all(
      files.map(async (f) => [f, await Bun.file(join(src, f)).text()] as [string, string]),
    ),
  );
};
const code = await read('**/*.ts');
const jsx = join(src, '../jsx');
/** Not what is installed. */
const inJsx = await Array.fromAsync(new Bun.Glob('**/*.{ts,tsx}').scan({ cwd: jsx }));
const components = inJsx.filter((file) => /^(?:lib\/)?\w+\.tsx?$/u.test(file));

/** Without comments, which may show an example. */
const bare = (text: string): string =>
  text.replaceAll(/\/\*[\s\S]*?\*\//gu, '').replaceAll(/\/\/.*$/gmu, '');

test('imports only its own files and the drawings of the icons, and keeps nothing and loads nothing', () => {
  const wrong = [...code].flatMap(([file, text]) =>
    [
      ...[...text.matchAll(/from '(?<spec>[^']+)'/gu)]
        .map((m) => m.groups?.['spec'] ?? '')
        .filter((spec) => !/^(?:\.\/[\w.]+|#icons\/drawings(?:\/solid)?)$/u.test(spec)),
      ...(bare(text).match(/\b(?:localStorage|sessionStorage|fetch)\b/gu) ?? []),
    ].map((found) => `${file}: ${found}`),
  );
  expect(wrong).toEqual([]);
});

test('the JSX components take the framework only through #jsx, and the CSS and helpers from src/', async () => {
  const texts = await Promise.all(
    components
      .filter((file) => !file.startsWith('runtime.'))
      .map(async (file) => [file, await Bun.file(join(jsx, file)).text()] as const),
  );
  const wrong = texts.flatMap(([file, text]) =>
    [...text.matchAll(/from '(?<spec>[^']+)'/gu)]
      .map((m) => m.groups?.['spec'] ?? '')
      .filter(
        (spec) =>
          !/^(?:#jsx|#icons|#icons\/svg|#icon-names|\.\/\w+|\.\/lib\/\w+|\.\.\/\w+|\.\/\w+\.module\.css|\.\.\/\.\.\/(?:drag|draw|page|picture)\/\w+|(?:\.\.\/)+src\/(?:badge|device(?:s|Shape|Tilt)|dom|errorArt|icons|keys|shareTags|toolbar|toolSelect|\w+\.module\.css))$/u.test(
            spec,
          ),
      )
      .map((spec) => `${file}: ${spec}`),
  );
  expect(texts.length).toBeGreaterThan(20);
  expect(wrong).toEqual([]);
});

test('drag and drop needs nothing from outside of its folder, so that it can be a package of its own', async () => {
  const folder = join(src, '../drag');
  const files = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: folder }));
  const texts = await Promise.all(files.map((file) => Bun.file(join(folder, file)).text()));
  const taken = texts.flatMap((text) =>
    [...text.matchAll(/from '(?<spec>[^']+)'/gu)].map((m) => m.groups?.['spec'] ?? ''),
  );
  expect(taken.length).toBeGreaterThan(10);
  expect(taken.filter((spec) => !/^\.\/\w+$/u.test(spec))).toEqual([]);
});

test('drawing takes from outside of its folder only what other tools over a page share', async () => {
  const folder = join(src, '../draw');
  const files = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: folder }));
  const texts = await Promise.all(files.map((file) => Bun.file(join(folder, file)).text()));
  const taken = texts.flatMap((text) =>
    [...text.matchAll(/from '(?<spec>[^']+)'/gu)].map((m) => m.groups?.['spec'] ?? ''),
  );
  expect(taken.length).toBeGreaterThan(10);
  expect(taken.filter((spec) => !/^(?:\.|\.\.\/page)\/\w+$/u.test(spec))).toEqual([]);
});

test('the tools over a page take nothing from outside of their folder', async () => {
  const folder = join(src, '../page');
  const files = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: folder }));
  const texts = await Promise.all(files.map((file) => Bun.file(join(folder, file)).text()));
  const taken = texts.flatMap((text) =>
    [...text.matchAll(/from '(?<spec>[^']+)'/gu)].map((m) => m.groups?.['spec'] ?? ''),
  );
  expect(taken.length).toBeGreaterThan(10);
  expect(taken.filter((spec) => !/^\.\/\w+$/u.test(spec))).toEqual([]);
});

test('pictures of the page take one library from outside of their folder', async () => {
  const folder = join(src, '../picture');
  const files = await Array.fromAsync(new Bun.Glob('**/*.ts').scan({ cwd: folder }));
  const texts = await Promise.all(files.map((file) => Bun.file(join(folder, file)).text()));
  const taken = texts.flatMap((text) =>
    [...text.matchAll(/from '(?<spec>[^']+)'/gu)].map((m) => m.groups?.['spec'] ?? ''),
  );
  expect(taken.filter((spec) => !/^\.\/\w+$/u.test(spec))).toEqual(['modern-screenshot']);
});

test('the JSX components say how they are compiled, whatever the tsconfig of the project', async () => {
  const files = components.filter((file) => file.endsWith('.tsx'));
  const texts = await Promise.all(files.map((file) => Bun.file(join(jsx, file)).text()));
  expect(texts.length).toBeGreaterThan(20);
  // Without the first, `"jsx": "react"` in the user's tsconfig still wins
  texts.forEach((text) => {
    expect(text).toStartWith('/** @jsxRuntime automatic */\n/** @jsxImportSource #jsx */\n');
  });
});

test('has no dependencies', async () => {
  const pkg: unknown = await Bun.file(join(src, '../package.json')).json();
  expect(pkg).toHaveProperty('private', true);
  expect(pkg).not.toHaveProperty('dependencies');
});

/** Where a popup goes depends on where its button is, which only the script can measure. */
const MEASURED = /\.style\.(?:left|top|maxHeight) = `\$\{[^`]*\}px`/gu;

test('sets no colors or sizes from TypeScript', () => {
  const wrong = [...code].filter(([, text]) =>
    /#[\da-f]{3,8}\b|\brgba?\(|\bstyle\b\s*[:.]|\d(?:px|rem)\b/iu.test(
      bare(text).replaceAll(MEASURED, ''),
    ),
  );
  expect(wrong.map(([file]) => file)).toEqual([]);
});
