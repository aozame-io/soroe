/**
 * Module mocking, like Storybook's `sb.mock()`: imports of a listed module are swapped while the
 * catalog is bundled, so components get the mock without any change to their code.
 *
 * - If a `__mocks__` file exists next to the module (or `<root>/__mocks__/<package>` for packages),
 *   imports resolve to that file.
 * - Otherwise the module is automocked: every exported function becomes a spy (`fn()`), which
 *   stories drive with `mocked(getUser).mockResolvedValue(...)`. `spy: true` keeps the real
 *   implementation behind the spy.
 *
 * Modules are listed in `mocks` (web-catalog.config) or with `sb.mock(import('./x'))` calls in
 * the preview file, which are read statically (never executed), as in Storybook.
 */
import { mkdir } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join } from 'node:path';

import type { BunPlugin, JavaScriptLoader } from 'bun';

import { isRecord } from '../guards';
import { ownPath } from '../ownPaths';

export type MockSpec = string | { path: string; spy?: boolean | undefined };

export type MockEntry = {
  /** As written (`./lib/session`, `uuid`); only used to pre-filter import specifiers. */
  spec: string;
  /** Absolute path of the real module. */
  path: string;
  /** Absolute path of the `__mocks__` file, when there is one. */
  replacement?: string | undefined;
  spy: boolean;
};

const RUNTIME = ownPath('#internal/mocking/runtime');
const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];

/** `sb.mock(import('../lib/session'))`, `sb.mock('../lib/session', { spy: true })`. */
const SB_MOCK =
  /\bsb\.mock\(\s*(?:import\(\s*)?(?<q>['"`])(?<spec>[^'"`]+)\k<q>\s*\)?\s*(?:,\s*(?<opts>\{[^}]*\}))?\s*\)/gu;

/** Reads `sb.mock(...)` calls from the preview file's source. Paths stay relative to that file. */
export function scanSbMocks(code: string): { spec: string; spy: boolean }[] {
  return [...code.matchAll(SB_MOCK)].flatMap((m) => {
    const spec = m.groups?.['spec'];
    if (spec === undefined) return [];
    const opts = m.groups?.['opts'] ?? '';
    return [{ spec, spy: /\bspy\s*:\s*true\b/u.test(opts) }];
  });
}

function isPackage(spec: string): boolean {
  return !spec.startsWith('.') && !isAbsolute(spec);
}

async function firstFile(candidates: string[]): Promise<string | undefined> {
  const found = await Promise.all(
    candidates.map(async (c) => ((await Bun.file(c).exists()) ? c : undefined)),
  );
  return found.find((c) => c !== undefined);
}

/** `src/lib/session.ts` -> `src/lib/__mocks__/session.{ts,tsx,...}`; `uuid` -> `<root>/__mocks__/uuid.*`. */
function replacementFor(spec: string, path: string, root: string): Promise<string | undefined> {
  const dir = isPackage(spec) ? join(root, '__mocks__') : join(dirname(path), '__mocks__');
  const name = isPackage(spec) ? spec : basename(path, extname(path));
  return firstFile(EXTENSIONS.map((ext) => join(dir, `${name}${ext}`)));
}

/** Resolves config `mocks` (relative to root) and `sb.mock` calls (relative to the preview file). */
export async function resolveMocks(
  root: string,
  specs: MockSpec[],
  previewFile: string | undefined,
): Promise<MockEntry[]> {
  const listed = specs.map((s) =>
    typeof s === 'string'
      ? { spec: s, spy: false, from: root }
      : { spec: s.path, spy: s.spy === true, from: root },
  );
  const fromPreview =
    previewFile === undefined
      ? []
      : scanSbMocks(await Bun.file(previewFile).text()).map(({ spec, spy }) => ({
          spec,
          spy,
          from: dirname(previewFile),
        }));
  const resolved = await Promise.all(
    [...listed, ...fromPreview].map(async ({ spec, spy, from }): Promise<MockEntry> => {
      let path: string;
      try {
        path = await Bun.resolve(spec, from);
      } catch {
        throw new Error(`mocks: cannot resolve "${spec}" from ${from}`);
      }
      return { spec, path, replacement: await replacementFor(spec, path, root), spy };
    }),
  );
  // A module listed twice keeps its last entry (preview `sb.mock` wins over the config).
  return [...new Map(resolved.map((e) => [e.path, e])).values()];
}

export function toMockSpecs(value: unknown): MockSpec[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((v): MockSpec[] => {
    if (typeof v === 'string') return [v];
    if (isRecord(v) && typeof v['path'] === 'string')
      return [{ path: v['path'], spy: v['spy'] === true }];
    return [];
  });
}

function loaderFor(path: string): JavaScriptLoader {
  const ext = extname(path).slice(1);
  return ext === 'tsx' || ext === 'jsx' || ext === 'ts' ? ext : 'js';
}

/** Writes `<cacheDir>/mocks/<name>.ts`: re-exports the module with every function replaced by a spy. */
async function writeAutomock(entry: MockEntry, cacheDir: string, index: number): Promise<string> {
  const code = await Bun.file(entry.path).text();
  const { exports } = new Bun.Transpiler({ loader: loaderFor(entry.path) }).scan(code);
  const label = basename(entry.path, extname(entry.path));
  const named = exports.filter((e) => e !== 'default');
  const lines = [
    '// generated by web-catalog (module mock) — do not edit',
    `import * as __original from ${JSON.stringify(entry.path)};`,
    `import { automock } from ${JSON.stringify(RUNTIME)};`,
    `const __m = automock({ ...__original }, ${String(entry.spy)}, ${JSON.stringify(label)});`,
    ...named.map((name) => `export const ${name} = __m[${JSON.stringify(name)}];`),
    exports.includes('default') ? 'export default __m["default"];' : '',
    '',
  ];
  const dir = join(cacheDir, 'mocks');
  await mkdir(dir, { recursive: true });
  const file = join(dir, `${String(index)}-${label}.ts`);
  const text = lines.join('\n');
  const prev = await Bun.file(file)
    .text()
    .catch(() => '');
  if (prev !== text) await Bun.write(file, text);
  return file;
}

function escapeRegExp(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}

type MockTargets = {
  /** Mocked file → the file imports of it go to (the `__mocks__` file or the generated automock). */
  targets: Map<string, string>;
  /** Files that must still see the real module: the wrappers and the `__mocks__` files themselves. */
  exempt: Set<string>;
  /** Only specifiers that could point at a mocked file are resolved. */
  filter: RegExp;
};

async function mockTargets(entries: MockEntry[], cacheDir: string): Promise<MockTargets> {
  const generated = await Promise.all(
    entries.map((entry, i) =>
      entry.replacement === undefined
        ? writeAutomock(entry, cacheDir, i)
        : Promise.resolve(entry.replacement),
    ),
  );
  const names = entries.map((e) =>
    escapeRegExp(isPackage(e.spec) ? e.spec : basename(e.path, extname(e.path))),
  );
  return {
    targets: new Map(entries.map((e, i) => [e.path, generated[i] ?? e.path])),
    exempt: new Set(generated),
    filter: new RegExp(`(?:^|/)(?:${names.join('|')})(?:\\.[cm]?[jt]sx?)?$`, 'u'),
  };
}

function swapTarget(t: MockTargets, resolved: string | undefined): { path: string } | undefined {
  if (resolved === undefined) return undefined;
  const target = t.targets.get(resolved);
  return target === undefined ? undefined : { path: target };
}

const skip = (t: MockTargets, importer: string): boolean =>
  t.exempt.has(importer) || importer === '';

/** Bundler plugin that swaps imports of mocked modules (used by `Bun.build` and the dev server). */
export function mockPlugin(entries: MockEntry[], cacheDir: string): BunPlugin {
  return {
    name: 'web-catalog-mocks',
    async setup(build) {
      if (entries.length === 0) return;
      const t = await mockTargets(entries, cacheDir);
      build.onResolve({ filter: t.filter }, async (args) => {
        if (skip(t, args.importer)) return undefined;
        const resolved = await Bun.resolve(args.path, dirname(args.importer)).catch(
          () => undefined,
        );
        return swapTarget(t, resolved);
      });
    },
  };
}

/**
 * The same swap for code that runs in Bun itself (`web-catalog/bun-test`): runtime plugins must
 * answer `onResolve` synchronously, so the targets are prepared first.
 */
export async function runtimeMockPlugin(
  entries: MockEntry[],
  cacheDir: string,
): Promise<BunPlugin> {
  const t = await mockTargets(entries, cacheDir);
  return {
    name: 'web-catalog-mocks',
    setup(build) {
      build.onResolve({ filter: t.filter }, (args) => {
        if (skip(t, args.importer)) return undefined;
        let resolved: string | undefined;
        try {
          // oxlint-disable-next-line node/no-sync -- ランタイムのプラグインの onResolve は同期で答える決まり
          resolved = Bun.resolveSync(args.path, dirname(args.importer));
        } catch {
          resolved = undefined;
        }
        return swapTarget(t, resolved);
      });
    },
  };
}

/** Environment variable that hands the mock list to the dev server's bundler plugin (see servePlugin.ts). */
export const MOCKS_ENV = 'WEB_CATALOG_MOCKS';

export function encodeMocks(entries: MockEntry[], cacheDir: string): string {
  return JSON.stringify({ entries, cacheDir });
}

export function decodeMocks(json: string | undefined): { entries: MockEntry[]; cacheDir: string } {
  const parsed: unknown = json === undefined || json === '' ? {} : JSON.parse(json);
  const data = isRecord(parsed) ? parsed : {};
  const entries = Array.isArray(data['entries'])
    ? data['entries'].flatMap((e): MockEntry[] =>
        isRecord(e) && typeof e['path'] === 'string' && typeof e['spec'] === 'string'
          ? [
              {
                spec: e['spec'],
                path: e['path'],
                replacement: typeof e['replacement'] === 'string' ? e['replacement'] : undefined,
                spy: e['spy'] === true,
              },
            ]
          : [],
      )
    : [];
  return { entries, cacheDir: typeof data['cacheDir'] === 'string' ? data['cacheDir'] : '' };
}

const SERVE_PLUGIN = ownPath('#internal/mocking/servePlugin');

/**
 * bunfig for the restarted dev server: the user's own bunfig (if any) plus our plugin under
 * `[serve.static] plugins`, so existing plugins (Tailwind etc.) keep working.
 */
export function serveBunfig(userBunfig: string): string {
  const ours = JSON.stringify(SERVE_PLUGIN);
  const section = /^\[serve\.static\][^\S\n]*$/mu;
  if (!section.test(userBunfig))
    return `${userBunfig.trimEnd()}\n\n[serve.static]\nplugins = [${ours}]\n`;
  const plugins = /^(?<head>plugins\s*=\s*\[)/mu;
  if (plugins.test(userBunfig)) return userBunfig.replace(plugins, `$<head>${ours}, `);
  return userBunfig.replace(section, `[serve.static]\nplugins = [${ours}]`);
}
