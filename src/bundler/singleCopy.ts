/**
 * One copy of each UI framework per catalog.
 *
 * The framework renderers and mocks (`next/link` → `mocks/link.tsx`, `#imports` → `mocks/app.ts`...)
 * live inside soroe and import `react`, `vue`, `svelte`... by name. When soroe is linked
 * into a project (workspaces, `npm link`, `file:`), those names resolve next to soroe, a
 * *second* copy of the framework: two Reacts mean "Invalid hook call", two Vues lose reactivity.
 * So when the project has its own copy, imports of these names made from soroe's own files
 * resolve to the project's copy, with the browser export conditions.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの onResolve は同期で答える
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

import type { PluginBuilder } from 'bun';

import { isRecord } from '../guards';
import { PACKAGE_ROOT } from '../ownPaths';
import { pluginRoot } from './pluginRoot';

const FRAMEWORKS =
  /^(?<name>react|react-dom|react-router|@tanstack\/[\w-]+|vue|@vue\/[\w-]+|svelte|preact|hono|lit|@angular\/[\w-]+)(?<sub>\/.*)?$/u;
/** The conditions Bun's bundler uses for the browser, in order of preference. */
const CONDITIONS = ['browser', 'import', 'module', 'default'];

/** True for soroe's own source files (not for packages in its node_modules). */
export function isOwnFile(path: string): boolean {
  return path.startsWith(PACKAGE_ROOT + sep) && !path.includes(`${sep}node_modules${sep}`);
}

/** The real directory of package `name` as seen from `from` (Node's lookup), if any. */
export function packageDir(name: string, from: string): string | undefined {
  // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder, and stops at the first copy (Node's lookup)
  for (let dir = from; ; dir = dirname(dir)) {
    const candidate = join(dir, 'node_modules', name);
    if (existsSync(join(candidate, 'package.json'))) return realpathSync(candidate);
    if (dirname(dir) === dir) return undefined;
  }
}

function pickCondition(target: unknown, conditions: readonly string[]): string | undefined {
  if (typeof target === 'string') return target;
  if (Array.isArray(target)) {
    // oxlint-disable-next-line no-restricted-syntax -- Node takes the first target that resolves, and does not look at the rest
    for (const t of target) {
      const found = pickCondition(t, conditions);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  if (!isRecord(target)) return undefined;
  // oxlint-disable-next-line no-restricted-syntax -- as above
  for (const condition of conditions) {
    if (condition in target) {
      const found = pickCondition(target[condition], conditions);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

/**
 * Resolves `subpath` (`.` or `./x`) through a package.json `exports` map, `*` patterns included.
 * `conditions` default to the browser ones Bun's bundler uses.
 */
export function resolveExports(
  exports: unknown,
  subpath: string,
  conditions: readonly string[] = CONDITIONS,
): string | undefined {
  if (typeof exports === 'string' || Array.isArray(exports))
    return subpath === '.' ? pickCondition(exports, conditions) : undefined;
  if (!isRecord(exports)) return undefined;
  if (!Object.keys(exports).some((k) => k.startsWith('.')))
    return subpath === '.' ? pickCondition(exports, conditions) : undefined;
  if (subpath in exports) return pickCondition(exports[subpath], conditions);
  const patterns = Object.entries(exports)
    .filter(([key]) => key.includes('*'))
    .map(([key, target]) => {
      const star = key.indexOf('*');
      return { head: key.slice(0, star), tail: key.slice(star + 1), target };
    });
  const found = patterns.find(
    ({ head, tail }) =>
      subpath.startsWith(head) &&
      subpath.endsWith(tail) &&
      subpath.length >= head.length + tail.length,
  );
  if (found === undefined) return undefined;
  const match = subpath.slice(found.head.length, subpath.length - found.tail.length);
  return pickCondition(found.target, conditions)?.replaceAll('*', match);
}

/** The file `sub` (`''` or `/x`) points at inside the package at `dir`. */
function entryOf(dir: string, sub: string): string | undefined {
  const manifest: unknown = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  if (!isRecord(manifest)) return undefined;
  if (manifest['exports'] !== undefined) {
    const target = resolveExports(manifest['exports'], `.${sub}`);
    return target === undefined ? undefined : join(dir, target);
  }
  try {
    return Bun.resolveSync(`.${sub}`, dir);
  } catch {
    return undefined;
  }
}

/** What a bare import (`pkg`, `@scope/pkg/sub`) made in `from` gives a browser bundle, if installed. */
export function packageEntry(spec: string, from: string): string | undefined {
  const { name = '', sub = '' } =
    /^(?<name>(?:@[^/]+\/)?[^/]+)(?<sub>\/.*)?$/u.exec(spec)?.groups ?? {};
  const dir = name === '' ? undefined : packageDir(name, from);
  return dir === undefined ? undefined : entryOf(dir, sub);
}

export function setupSingleCopy(build: PluginBuilder): void {
  const root = pluginRoot(build);
  build.onResolve({ filter: FRAMEWORKS }, ({ path, importer }) => {
    if (!isOwnFile(importer)) return undefined;
    const { name = '', sub = '' } = FRAMEWORKS.exec(path)?.groups ?? {};
    const project = packageDir(name, root);
    // No copy in the project, or the same copy soroe sees: Bun's own resolution is right.
    if (project === undefined || project === packageDir(name, dirname(importer))) return undefined;
    const file = entryOf(project, sub);
    return file === undefined ? undefined : { path: file };
  });
}
