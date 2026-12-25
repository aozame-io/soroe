/** Vite's additions to JavaScript, written out as plain imports (src/vite/syntax.ts). */
// oxlint-disable no-template-curly-in-string -- 試すコードの中のテンプレート
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { build } from 'vite';

import { isRecord } from '../../../src/guards';
import { directAliases } from '../../../src/vite/aliasImports';
import { plainSyntax } from '../../../src/vite/syntax';
import { removeProjects } from '../../styleProject';
import { type Opened, openVite } from '../../viteProjects';

let opened: Opened;
beforeAll(async () => {
  opened = await openVite({
    'vite.config.ts': `import { join } from 'node:path';
      export default { resolve: { alias: {
        '@': join(import.meta.dirname, 'src'), '#deep': join(import.meta.dirname, 'src/deep'),
        near: join(import.meta.dirname, 'src/a.js'),
      } } };`,
    'tsconfig.json': '{ "compilerOptions": { "paths": { "#deep/*": ["./src/deep/*"] } } }',
    'src/a.js': "export default 'a'; export const name = 'A';",
    'src/b.js': "export default 'b'; export const name = 'B';",
    'src/deep/c.js': "export default 'c'; export const name = 'C';",
    'src/deep/.hidden.js': "export default 'h';",
    'src/deep/node_modules/p/d.js': "export default 'd';",
    'src/note.md': '# note',
    'src/logo.svg': '<svg/>',
  });
});
afterAll(removeProjects);

const id = (): string => join(opened.root, 'src/main.js');
const written = (code: string): Promise<string> => plainSyntax(code, id(), opened.container);

describe('import.meta.glob', () => {
  /** What `code` exports as `default`, bundled by Bun after our rewriting. */
  async function ours(code: string): Promise<unknown> {
    const file = join(opened.root, 'src/.ours.js');
    // Text imports are the business of query.ts
    const plain = await plainSyntax(code, file, opened.container);
    const texts = plain
      .replaceAll(/import\("(?<path>[^"]+)\?raw"\)/gu, 'import("$<path>", {with: {type: "text"}})')
      .replaceAll(/from "(?<path>[^"]+)\?raw"/gu, 'from "$<path>" with {type: "text"}');
    await Bun.write(file, texts);
    const mod: unknown = await import(`${file}?${Bun.hash(code).toString(36)}`);
    return isRecord(mod) ? mod['default'] : undefined;
  }

  /** The same of a real Vite build. */
  async function vites(code: string): Promise<unknown> {
    const input = join(opened.root, 'src/.theirs.js');
    await Bun.write(input, code);
    const out = join(opened.root, `out-${Bun.hash(code).toString(36)}`);
    await build({
      root: opened.root,
      configFile: join(opened.root, 'vite.config.ts'),
      logLevel: 'silent',
      build: {
        outDir: out,
        minify: false,
        modulePreload: false,
        lib: { entry: input, formats: ['es'], fileName: 'out' },
      },
    });
    const mod: unknown = await import(join(out, 'out.js'));
    return isRecord(mod) ? mod['default'] : undefined;
  }

  /** Loads what is lazy, so that both sides can be compared. */
  async function settle(value: unknown): Promise<unknown> {
    if (!isRecord(value)) return value;
    const entries = await Promise.all(
      Object.entries(value).map(async ([key, v]) => {
        const loaded: unknown = typeof v === 'function' ? await Reflect.apply(v, undefined, []) : v;
        return [key, typeof v === 'function' ? { lazy: plain(loaded) } : plain(loaded)] as const;
      }),
    );
    return Object.fromEntries(entries);
  }
  const plain = (v: unknown): unknown => (isRecord(v) ? { ...v } : v);

  test.each([
    "import.meta.glob('./*.js', { eager: true, import: 'name' })",
    "import.meta.glob(['./**/*.js', '!./b.js'])",
    "import.meta.glob(['./**/*.js', '!**/deep/**'], { eager: true })",
    "import.meta.glob('/src/deep/*.js', { import: 'default' })",
    "import.meta.glob('@/deep/*.js', { eager: true, import: 'default' })",
    "import.meta.glob('./*.md', { query: '?raw', eager: true, import: 'default' })",
    "import.meta.glob('./*.md', { query: 'raw', import: 'default' })",
    "import.meta.glob('../src/deep/*.js', { import: '*' })",
    "import.meta.glob('./*.js', { base: './deep', eager: true, import: 'default' })",
    "import.meta.glob('./deep/*.js', { base: '/src', eager: true, import: 'default' })",
    "import.meta.glob('./nowhere/*.js')",
    "import.meta.glob('./deep/**/*.js', { exhaustive: true, eager: true, import: 'default' })",
  ])('gives what Vite gives: %s', async (call) => {
    const code = `const all = ${call};\nexport default all;`;
    const [a, b] = [await settle(await ours(code)), await settle(await vites(code))];
    expect(a).toEqual(b);
  });

  test('older forms, type arguments and queries as objects', async () => {
    expect(await written("import.meta.glob('./*.md', { as: 'raw', eager: true })")).toContain(
      `import { default as __vite_import_0 } from "${opened.root}/src/note.md?raw"`,
    );
    const typed =
      'import.meta.glob<{ a: Map<string, 1> }>(`./*.md`, { query: { url: true, w: 3 } })';
    expect(await written(typed)).toContain(
      `() => import("${opened.root}/src/note.md?url&w=3").then((m) => m["default"])`,
    );
  });

  test('keeps the lines, and leaves comments and other code alone', async () => {
    const code = "import.meta.glob(\n  './none/*',\n);\nlast;";
    expect(await written(code)).toBe('({  })\n\n;\nlast;');
    for (const same of [
      "// import.meta.glob('./*.js')",
      " * import.meta.glob('./*.js')",
      "x(); // import.meta.glob('./*.js')",
      'import.meta.glob(',
      'import.meta.url',
      "import('./a.js')",
    ])
      // oxlint-disable-next-line no-await-in-loop -- 1 つずつ見る
      expect(await written(same)).toBe(same);
  });

  test('says which file has an argument that is no literal', async () => {
    await expect(written('import.meta.glob(pattern)')).rejects.toThrow(
      /src\/main\.js: import\.meta\.glob\(\) takes only literals/u,
    );
  });
});

describe('paths with variables', () => {
  test('dynamic imports find their file while running', async () => {
    const file = join(opened.root, 'src/dynamic.js');
    const code = [
      'export const near = (n) => import(`./${n}.js`);',
      'export const deep = (n) => import(/* webpackChunkName: "x" */ `@/deep/${n}.js`);',
    ].join('\n');
    await Bun.write(file, await plainSyntax(code, file, opened.container));
    const mod: unknown = await import(file);
    if (!isRecord(mod)) throw new Error('no module');
    const load = async (fn: string, name: string): Promise<unknown> => {
      const run = mod[fn];
      return typeof run === 'function' ? Reflect.apply(run, undefined, [name]) : undefined;
    };
    expect(await load('near', 'b')).toMatchObject({ name: 'B' });
    expect(await load('deep', 'c')).toMatchObject({ name: 'C' });
    await expect(load('near', 'zz')).rejects.toThrow('Unknown variable dynamic import: ./zz.js');
  });

  test('left as they are where Vite has no rule for them', async () => {
    for (const same of [
      'import(`${all}`)',
      'import(`./${noExtension}`)',
      'import(`pkg/${a}.js`)',
      '// import(`./${n}.js`)',
      'new URL(`${all}`, import.meta.url)',
    ])
      // oxlint-disable-next-line no-await-in-loop -- 1 つずつ見る
      expect(await written(same)).toBe(same);
  });
});

describe('new URL(…, import.meta.url)', () => {
  test('files, workers, templates and aliases become imports', async () => {
    const { root } = opened;
    expect(await written("new URL('./logo.svg', import.meta.url).href")).toBe(
      `new URL(__vite_import_0, globalThis.document?.baseURI).href\n;import { default as __vite_import_0 } from "${root}/src/logo.svg?url";\n`,
    );
    expect(await written("new URL('@/logo.svg', import.meta.url)")).toContain('logo.svg?url"');
    expect(
      await written("new Worker(new URL('./a.js', import.meta.url), { type: 'module' })"),
    ).toContain('src/a.js?worker&url"');
    expect(await written("new SharedWorker(new URL('./a.js', import.meta.url))")).toContain(
      'src/a.js?worker&url"',
    );
    const template = await written('new URL(`./${name}.svg`, import.meta.url)');
    expect(template).toContain('{ "./logo.svg": __vite_import_0 })[`./${name}.svg`]');
  });

  test('other addresses stay', async () => {
    for (const same of [
      "new URL('https://example.com/a.svg', import.meta.url)",
      "new URL('/logo.svg', import.meta.url)",
      "new URL('./none.svg', import.meta.url)",
      "// new URL('./logo.svg', import.meta.url)",
    ])
      // oxlint-disable-next-line no-await-in-loop -- 1 つずつ見る
      expect(await written(same)).toBe(same);
  });
});

test('imports through an alias name their file, unless Bun finds the same one', async () => {
  const { container, root } = opened;
  const native = (spec: string, dir: string): string | undefined => {
    try {
      return Bun.resolveSync(spec, dir);
    } catch {
      return undefined;
    }
  };
  const code = [
    "import a from '@/a';",
    "export * from 'near';",
    "const c = import('@/deep/c.js');",
    "import '#deep/c';",
    "import other from 'preact';",
    "import '@/gone';",
  ].join('\n');
  expect(directAliases(code, id(), container, native).split('\n')).toEqual([
    `import a from "${root}/src/a.js";`,
    `export * from "${root}/src/a.js";`,
    `const c = import("${root}/src/deep/c.js");`,
    "import '#deep/c';",
    "import other from 'preact';",
    "import '@/gone';",
  ]);
  expect(directAliases("import '@/a'", '\0virtual', container, () => undefined)).toContain('a.js');
});

test('an import that is only text (a code sample in a string) stays as written', () => {
  const { container, root } = opened;
  // What an MDX page with a code block compiles to: rewritten, the path's quotes would end the string
  const code = [
    String.raw`const sample = "import a from '@/a';\nimport('@/a')";`,
    String.raw`const one = 'say \'hi\' from "@/a"';`,
    'const many = `',
    "import a from '@/a';",
    '`;',
    "import a from '@/a';",
  ];
  const out = directAliases(code.join('\n'), id(), container, () => undefined).split('\n');
  expect(out.slice(0, 5)).toEqual(code.slice(0, 5));
  expect(out[5]).toBe(`import a from "${root}/src/a.js";`);
});
