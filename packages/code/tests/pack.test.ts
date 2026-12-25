/** The viewers as the package that npm gets: the same HTML from all three frameworks, the languages in files of their own, the types. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

import { installUi } from '../../../tests/packedUi';
import { packCode } from '../pack';
import { LANGUAGES } from '../src/languages';

const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

let app: string;
const packed = (...path: string[]): string => join(app, 'node_modules/@soroe/code', ...path);
const read = (...path: string[]): Promise<string> => Bun.file(packed(...path)).text();

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-code-'));
  await Promise.all([packCode(packed()), installUi(join(app, 'node_modules/@soroe/ui'))]);
  await mkdir(join(app, 'node_modules/@types'), { recursive: true });
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await Promise.all(
    [
      'react',
      'react-dom',
      'scheduler',
      '@types/react',
      '@types/react-dom',
      'csstype',
      'preact',
      'hono',
    ].map((name) => symlink(installed(name), join(app, 'node_modules', name))),
  );
  // Preact has no server renderer in this repository, and the viewers have hooks: happy-dom draws them
  await symlink(
    installed('@happy-dom/global-registrator'),
    join(app, 'node_modules/@happy-dom-registrator'),
  );
}, 120_000);
afterAll(() => rm(app, { recursive: true, force: true }));

const PAGE: Record<Framework, string> = {
  react: `import { renderToStaticMarkup } from 'react-dom/server';
    const html = (node) => renderToStaticMarkup(node);`,
  preact: `import { GlobalRegistrator } from '@happy-dom-registrator';
    import { render } from 'preact';
    GlobalRegistrator.register();
    const html = (node) => {
      const host = document.createElement('div');
      render(node, host);
      return host.innerHTML;
    };`,
  hono: `const html = (node) => String(node);`,
};

/** What each framework writes for the same two texts. */
async function drawn(framework: Framework): Promise<string[]> {
  const file = join(app, `${framework}.tsx`);
  await Bun.write(
    file,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { CodeStyles, CodeViewer, DiffViewer } from '@soroe/code/${framework}';
${PAGE[framework]}
const pages = [
  <CodeViewer name="a.ts" text={'const a = "<b>";\\nconst b = 2;\\n'} marked={[2]} />,
  <DiffViewer name="a.ts" before={'one\\ntwo'} after={'one\\nthree'} bar={false} />,
  <CodeStyles nonce="abc" />,
];
console.log(JSON.stringify(pages.map(html)));`,
  );
  const printed: unknown = await Bun.$`bun ${file}`.cwd(app).json();
  if (!Array.isArray(printed)) throw new Error('no list');
  return printed.map(String);
}

/** Without what the frameworks write differently for the same page: a style, and an empty attribute. */
const plain = (html: string): string =>
  html
    .replaceAll('tabIndex', 'tabindex')
    .replaceAll('=""', '')
    .replaceAll(/ style="[^"]*"/gu, '')
    .replaceAll(/<!--.*?-->/gu, '');
const textOf = (html: string): string => html.replaceAll(/<[^>]*>/gu, '');

test('a server writes the whole code and the changes, the same with each framework', async () => {
  const [react = [], preact = [], hono = []] = await Promise.all(FRAMEWORKS.map(drawn));
  const [, changes = ''] = react.map(plain);
  expect(preact.map(plain)[1]).toBe(changes);
  expect(hono.map(plain)[1]).toBe(changes);
  [react, preact, hono].forEach(([viewer = '']) => {
    expect(textOf(viewer)).toEndWith(
      'const a = "&lt;b&gt;";\nconst b = 2;\n'.replaceAll(
        '"',
        viewer.includes('&quot;') ? '&quot;' : '"',
      ),
    );
    expect(viewer).toContain('data-line="2"');
  });
  expect(textOf(changes)).toBe('one\nRemoved: two\nAdded: three\n');

  const css = await read('styles.css');
  expect(css).toStartWith('@layer soroe {');
  const used = [...changes.matchAll(/class="(?<names>[^"]+)"/gu)]
    .flatMap((match) => match.groups?.['names']?.split(' ') ?? [])
    .filter((name) => /^soroe-(?:code|diff)-/u.test(name));
  expect(used.length).toBeGreaterThan(10);
  new Set(used).forEach((name) => {
    expect(css, name).toContain(`.${name}`);
  });
  // Only hono on a server draws the styles itself, with the nonce of the page
  expect([react[2], preact[2]]).toEqual(['', '']);
  expect(hono[2]).toBe(`<style nonce="abc">${css}</style>`);
}, 60_000);

test('an app gets the engine and each language in files of their own, once, and none of them at first', async () => {
  const entry = join(app, 'one.ts');
  await Bun.write(
    entry,
    `import { CodeViewer } from '@soroe/code/preact';\nconsole.log(CodeViewer);`,
  );
  const { outputs } = await Bun.build({
    entrypoints: [entry],
    minify: true,
    splitting: true,
    conditions: ['browser'],
    external: ['preact', 'preact/*', '@soroe/ui', '@soroe/ui/*'],
  });
  // What the page loads before anything is shown: the script and what it imports, not what it fetches later
  const texts = new Map(
    await Promise.all(
      outputs.map(async (file) => [basename(file.path), await file.text()] as const),
    ),
  );
  const loaded = new Set(['one.js']);
  loaded.forEach((name) => {
    const text = texts.get(name) ?? '';
    [...text.matchAll(/(?:from|import)"\.\/(?<file>[^"]+)"/gu)].forEach((match) => {
      loaded.add(match.groups?.['file'] ?? '');
    });
  });
  const js = Array.from(loaded, (name) => texts.get(name) ?? '').join('\n');
  expect(js).toContain('soroe-code-viewer');
  // What an app pays before a text shows: highlight.js is not in it
  expect(js.length).toBeLessThan(20_000);
  expect(js).not.toContain('registerAliases');
  // Nor what draws comments, for an app that has none
  expect(js).not.toContain('CommentArea');
  expect([...texts.values()].some((text) => text.includes('CommentArea'))).toBe(true);
  const files = await Array.fromAsync(new Bun.Glob('*.js').scan({ cwd: packed('highlight') }));
  expect(files.toSorted()).toEqual(
    ['core', ...Object.keys(LANGUAGES)].map((name) => `${name}.js`).toSorted(),
  );
  expect(outputs.filter((file) => file.kind === 'chunk').length).toBeGreaterThanOrEqual(
    Object.keys(LANGUAGES).length,
  );
}, 60_000);

test('the scripts find the languages, from the folder and from the file for a server', async () => {
  const [folder, server] = await Promise.all([
    Array.fromAsync(new Bun.Glob('*.js').scan({ cwd: packed('react') })).then((files) =>
      Promise.all(files.map((file) => read('react', file))),
    ),
    read('react.server.js'),
  ]);
  const from = (js: string): string[] =>
    [...js.matchAll(/import\("(?<path>[^"]+)"\)/gu)].map((match) => match.groups?.['path'] ?? '');
  const languages = Object.keys(LANGUAGES);
  expect(new Set(folder.flatMap(from))).toEqual(
    new Set([
      './notedCode.js',
      './notedDiff.js',
      ...['core', ...languages].map((name) => `../highlight/${name}.js`),
    ]),
  );
  expect(new Set(from(server))).toEqual(
    new Set(['core', ...languages].map((name) => `./highlight/${name}.js`)),
  );
  const [viewer, notices] = await Promise.all([
    read('react/codeViewer.js'),
    read('THIRD_PARTY_NOTICES.md'),
  ]);
  expect(viewer).toStartWith("'use client';");
  ['highlight.js', 'jsdiff', 'Redistribution'].forEach((word) => {
    expect(notices).toContain(word);
  });
});

test('the types fit each framework and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { codeFiles, CodeStyles, CodeViewer, DiffViewer, languageOf, type CodeViewerProps, type DiffPlace, type DiffViewerProps } from '@soroe/code/${framework}';
import { FilePreview } from '@soroe/ui/${framework}';
const code: CodeViewerProps = { text: 'a', name: 'a.ts', marked: [1, [3, 4]], gutter: ({ line }) => line };
const diff: DiffViewerProps = { before: 'a', after: 'b', defaultView: 'split', gutter: ({ side, line }: DiffPlace) => side + line };
export const language: string | undefined = languageOf('a.ts');
export const all = [<CodeViewer {...code} />, <DiffViewer {...diff} />, <DiffViewer patch="" />, <CodeStyles />, <FilePreview items={[]} current={undefined} onCurrent={() => {}} viewers={[codeFiles]} source={() => '/a'} />, ${use}];`,
    );
    await Bun.write(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ESNext',
          lib: ['ESNext', 'DOM', 'DOM.Iterable'],
          module: 'preserve',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          jsxImportSource: framework === 'hono' ? 'hono/jsx' : framework,
          strict: true,
          exactOptionalPropertyTypes: true,
          noEmit: true,
          types: [],
        },
      }),
    );
    const { stdout, stderr, exitCode } = await Bun.$`bun check --no-script -p .`
      .cwd(dir)
      .nothrow()
      .quiet();
    return exitCode === 0 ? '' : stdout.toString() + stderr.toString();
  };
  // oxlint-disable-next-line no-restricted-syntax -- 同じフォルダに書いて、1 つずつ見る
  for (const framework of FRAMEWORKS) {
    // oxlint-disable no-await-in-loop -- 同じフォルダに書いて、1 つずつ見る
    expect(await check(framework, '<CodeViewer text="a" />'), framework).toBe('');
    expect(await check(framework, '<DiffViewer defaultView="both" />'), framework).toContain(
      'is not assignable',
    );
    // oxlint-enable no-await-in-loop
  }
}, 120_000);
