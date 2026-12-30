/**
 * Writes vendor/ (`mise run vendor`; `mise install` runs it after `bun install`): the libraries
 * that soroe runs in the preview, bundled into its own files so that installing
 * soroe installs no dependencies, as Storybook does for `storybook/test`.
 *
 * - vendor/testing.js + .d.ts: Testing Library, user-event, jest-dom, Vitest's expect / spy and
 *   chai (entries: scripts/vendor/testing.ts and testing.types.ts). Not minified; the users'
 *   catalog build minifies it.
 * - vendor/spy.js + .d.ts: Vitest's spy alone (scripts/vendor/spy.ts), for `fn()` and the mocks,
 *   which the preview loads without the rest. It and testing.js share one copy of @vitest/spy
 *   (vendor/chunk-*.js), so a spy is the same kind of spy everywhere.
 * - vendor/markdown.js + .d.ts (+ marked.d.ts): marked, loaded by the `<Markdown>` doc block on first use.
 * - vendor/postcssImport.js + .d.ts: postcss-import, run by the bundler (not the preview) in projects
 *   with a PostCSS config, as Vite does. soroe passes its own `resolve` and `load`, so the two
 *   packages postcss-import does that with are left out.
 * - vendor/preact.js + .d.ts: Preact, which draws the catalog's own screens (not the preview).
 * - vendor/valibot.js + .d.ts: Valibot, which checks the data that comes from outside (docs/DATA.md).
 * - vendor/acorn.js + .d.ts: acorn, which reads the project's modules for the list of changed stories.
 * - vendor/sucrase.js + .d.ts: Sucrase, which compiles the TSX written in the Code tab, loaded on the
 *   first edit.
 * - vendor/ui/: the parts of Najimu that Soroe's own screens are made of (scripts/vendor/najimu.ts).
 * - vendor/LICENSES.md: the license of every package bundled above.
 *
 * The libraries are devDependencies, so their versions come from bun.lock. vendor/ is not
 * committed (.gitignore) but is in the published package (package.json `files`). Re-running is
 * skipped while bun.lock and these scripts are unchanged (STAMP below); `--force` rebuilds.
 */
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';

import type { BunPlugin } from 'bun';

import { bundleTypes } from './vendor/bundleTypes';
import { PALETTE, SIZES, vendorNajimu } from './vendor/najimu';
import { oneAriaQuery } from './vendor/oneAriaQuery';

const OUT = 'vendor';
const ENTRY = 'scripts/vendor/testing.ts';
const TYPES_ENTRY = 'scripts/vendor/testing.types.ts';
const SPY_ENTRY = 'scripts/vendor/spy.ts';
const MARKDOWN_ENTRY = 'scripts/vendor/markdown.ts';
const POSTCSS_ENTRY = 'scripts/vendor/postcssImport.ts';
const PREACT_ENTRY = 'scripts/vendor/preact.ts';
const VALIBOT_ENTRY = 'scripts/vendor/valibot.ts';
const ACORN_ENTRY = 'scripts/vendor/acorn.ts';
const SUCRASE_ENTRY = 'scripts/vendor/sucrase.ts';
// vendor/ の外に置く（公開物に入れない）。node_modules ごと消えれば作り直す
const STAMP = 'node_modules/.cache/soroe-vendor.stamp';

async function stamp(): Promise<string> {
  const hash = createHash('sha256');
  const parts = await readdir('scripts/vendor/ui');
  const files = [
    'bun.lock',
    'scripts/vendor.ts',
    'scripts/vendor/bundleTypes.ts',
    'scripts/vendor/najimu.ts',
    'scripts/vendor/oneAriaQuery.ts',
    PALETTE,
    SIZES,
    ...parts.map((name) => `scripts/vendor/ui/${name}`),
    ENTRY,
    TYPES_ENTRY,
    SPY_ENTRY,
    MARKDOWN_ENTRY,
    POSTCSS_ENTRY,
    PREACT_ENTRY,
    VALIBOT_ENTRY,
    ACORN_ENTRY,
    SUCRASE_ENTRY,
  ];
  const texts = await Promise.all(files.map((file) => readFile(file)));
  texts.forEach((text) => {
    hash.update(text);
  });
  return hash.digest('hex');
}

/** `node_modules/@scope/name/...` → the package's directory, or undefined for our own files. */
function packageDir(input: string): string | undefined {
  const parts = input.split(/[\\/]/u);
  const at = parts.lastIndexOf('node_modules');
  if (at === -1) return undefined;
  const scoped = parts[at + 1]?.startsWith('@') === true;
  return parts.slice(0, at + (scoped ? 3 : 2)).join(sep);
}

/** Replaces postcss-import's defaults for `resolve` and `load`, which soroe never calls. */
const withoutDefaults: BunPlugin = {
  name: 'postcss-import-defaults',
  setup(build) {
    build.onResolve({ filter: /^(?:resolve|read-cache)$/u }, ({ path }) => ({
      path,
      namespace: 'unused',
    }));
    build.onLoad({ filter: /.*/u, namespace: 'unused' }, () => ({
      contents: 'module.exports = undefined;',
      loader: 'js',
    }));
  },
};

/** Bundles the entries into OUT (`<entry name>.js`, shared code in `chunk-<hash>.js`). */
async function bundle(
  entries: string[],
  options: Pick<Bun.BuildConfig, 'target' | 'plugins' | 'minify'> = {},
): Promise<Set<string>> {
  const result = await Bun.build({
    target: 'browser',
    ...options,
    entrypoints: entries,
    outdir: OUT,
    format: 'esm',
    splitting: entries.length > 1,
    naming: { entry: '[name].[ext]', chunk: 'chunk-[hash].[ext]' },
    metafile: true,
    // Keep the libraries' license comments (/*! ... */, @license).
    banner: `// Generated by scripts/vendor.ts from ${entries.join(', ')}. Licenses: vendor/LICENSES.md\n`,
  });
  if (!result.success) throw new AggregateError(result.logs, entries.join(', '));
  const dirs = new Set<string>();
  Object.keys(result.metafile?.inputs ?? {}).forEach((input) => {
    const dir = packageDir(input);
    if (dir !== undefined) dirs.add(dir);
  });
  return dirs;
}

/** 束ねる道具が読めない書き方を直す。版が上がって形が変わったら止まる */
const EDITS: Record<string, [from: string | RegExp, to: string][]> = {
  '@types/deep-eql/index.d.cts': [['export = deepEqual;', 'export default deepEqual;']],
  '@types/chai/index.d.ts': [
    [/import deepEqual = require\((?<from>.+)\);/u, 'import deepEqual from $<from>;'],
    // これがあると、`namespace Chai` の中の型の `Assertion` が、この値のこととして書き直される。使わないので消す
    ['export const Assertion: Chai.AssertionStatic;', ''],
  ],
  '@testing-library/jest-dom/types/matchers.d.cts': [
    [/export = matchers$/mu, 'export default matchers;'],
  ],
};

async function types(): Promise<string> {
  const dts = await bundleTypes(TYPES_ENTRY, {
    inline: true,
    prepare: async (dir) => {
      await Promise.all(
        Object.entries(EDITS).map(async ([path, edits]) => {
          const file = join(dir, '_node_modules', path);
          const text = edits.reduce(
            (before, [from, to]) => {
              const after = before.replace(from, to);
              if (after === before) throw new Error(`${path} に ${String(from)} が無い`);
              return after;
            },
            await readFile(file, 'utf8'),
          );
          await writeFile(file, text);
        }),
      );
    },
  });
  return `// Generated by scripts/vendor.ts from ${TYPES_ENTRY}. Licenses: vendor/LICENSES.md\n${dts}`;
}

async function licenseText(dir: string): Promise<string> {
  const names = await readdir(dir);
  const name = names.toSorted().find((n) => /^licen[cs]e/iu.test(n));
  if (name === undefined) throw new Error(`no license file in ${dir}`);
  const text = await readFile(join(dir, name), 'utf8');
  return text.trim();
}

/** What the package itself bundles from others: their notices have to come along */
async function noticesText(dir: string): Promise<string> {
  const file = Bun.file(join(dir, 'THIRD_PARTY_NOTICES.md'));
  if (!(await file.exists())) return '';
  const text = await file.text();
  return `\n${text.replace(/^# .*\n+/u, '').trim()}\n`;
}

type Manifest = { name: string; version: string; license?: string };

async function licenseEntry(dir: string): Promise<[string, string]> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- node_modules の package.json（形は npm が保証する）
  const pkg = (await Bun.file(join(dir, 'package.json')).json()) as Manifest;
  const title = `${pkg.name}@${pkg.version}`;
  const [text, inside] = await Promise.all([licenseText(dir), noticesText(dir)]);
  return [
    title,
    `## ${title} (${pkg.license ?? 'see below'})\n\n\`\`\`text\n${text}\n\`\`\`\n${inside}`,
  ];
}

async function licenses(dirs: Set<string>): Promise<string> {
  const entries = new Map(await Promise.all([...dirs].map(licenseEntry)));
  const body = [...entries.keys()]
    .toSorted()
    .map((key) => entries.get(key))
    .join('\n');
  return `# Bundled third-party packages\n\nThe files in this directory bundle the packages below (scripts/vendor.ts).\n\n${body}`;
}

const SPY_TYPES = `// Generated by scripts/vendor.ts: the types of vendor/spy.js (@vitest/spy, inlined in testing.d.ts)
export {
  clearAllMocks,
  createMockInstance,
  fn,
  isMockFunction,
  resetAllMocks,
  restoreAllMocks,
  spyOn,
  type Constructable,
  type MaybeMocked,
  type MaybeMockedDeep,
  type MaybePartiallyMocked,
  type MaybePartiallyMockedDeep,
  type Mock,
  type MockContext,
  type MockInstance,
  type MockInstanceOption,
  type MockResult,
  type Mocked,
  type MockedFunction,
  type Procedure,
} from './testing.js';
`;

const force = process.argv.includes('--force');
const want = await stamp();
const have = await Bun.file(STAMP)
  .text()
  .catch(() => '');
const complete = await Bun.file(join(OUT, 'testing.js')).exists();
if (force || !complete || have.trim() !== want) await write();

async function write(): Promise<void> {
  const started = performance.now();
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const testing = await bundle([ENTRY, SPY_ENTRY], { plugins: [oneAriaQuery] });
  const markdown = await bundle([MARKDOWN_ENTRY], { minify: true });
  const postcss = await bundle([POSTCSS_ENTRY], { target: 'bun', plugins: [withoutDefaults] });
  const preact = await bundle([PREACT_ENTRY]);
  const valibot = await bundle([VALIBOT_ENTRY]);
  const acorn = await bundle([ACORN_ENTRY], { target: 'bun', minify: true });
  const sucrase = await bundle([SUCRASE_ENTRY], { minify: true });
  await writeFile(join(OUT, 'testing.d.ts'), await types());
  // spy.js is a part of testing.js, so its types are those of testing.d.ts
  await writeFile(join(OUT, 'spy.d.ts'), SPY_TYPES);
  // markdown.js exports only Marked: its types come from marked's own declarations
  await writeFile(join(OUT, 'marked.d.ts'), await readFile('node_modules/marked/lib/marked.d.ts'));
  await writeFile(join(OUT, 'markdown.d.ts'), "export { Marked } from './marked';\n");
  await writeFile(
    join(OUT, 'postcssImport.d.ts'),
    `// Generated by scripts/vendor.ts: the types of vendor/postcssImport.js
export declare function postcssImport(options: {
  root: string;
  resolve: (id: string, basedir: string) => string;
  load: (file: string) => Promise<string>;
}): object;
`,
  );
  // Only for this repository's own type check: no type that users read refers to Preact
  // (tests/manager/managerTypes.test.ts), so its declarations are not copied
  await writeFile(
    join(OUT, 'preact.d.ts'),
    "export * from 'preact';\nexport * from 'preact/hooks';\nexport * from 'preact/jsx-runtime';\n",
  );
  // Also only for this repository: the types that users read are written out, without Valibot's
  await writeFile(join(OUT, 'valibot.d.ts'), await readFile(VALIBOT_ENTRY));
  await writeFile(join(OUT, 'acorn.d.ts'), await readFile(ACORN_ENTRY));
  await writeFile(join(OUT, 'sucrase.d.ts'), await readFile(SUCRASE_ENTRY));
  const najimu = await vendorNajimu(join(OUT, 'ui'));
  const dirs = new Set([
    ...testing,
    ...markdown,
    ...postcss,
    ...preact,
    ...valibot,
    ...acorn,
    ...sucrase,
    ...najimu,
  ]);
  await writeFile(join(OUT, 'LICENSES.md'), await licenses(dirs));
  await mkdir(dirname(STAMP), { recursive: true });
  await writeFile(STAMP, `${want}\n`);
  console.warn(
    `vendor: ${String(dirs.size)} packages → ${relative('.', OUT)}${sep} (${(performance.now() - started).toFixed(0)} ms)`,
  );
}
