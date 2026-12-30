/** How stylesheets find the files they name: `@import`, `@use` and `url()`. */
// oxlint-disable node/no-sync -- postcss-import と Sass の解決は同期で 1 つずつ答える
import { existsSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';

import { isRecord, stringOr } from '../../shared/guards';
import { packageEntries } from '../bundler/packageJson';
import { packageDir, resolveExports } from '../bundler/singleCopy';

export const isFile = (path: string): boolean =>
  existsSync(path) && statSync(path, { throwIfNoEntry: false })?.isFile() === true;

const PACKAGE = /^(?<name>(?:@[^/]+\/)?[^/@][^/]*)(?<sub>\/.*)?$/u;

/** The conditions of `exports` for stylesheets, which are also fields of a package.json. */
type Condition = 'default' | 'less' | 'sass' | 'style';

// On globalThis: Bun may load the plugins apart from the config file's copy of this module
const ALIASES = Symbol.for('soroe.styles.aliases');
type Aliases = Record<string, string>;

function styleAliases(): Map<string, Aliases> {
  const existing: unknown = Reflect.get(globalThis, ALIASES);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Map に入れるのは setStyleAliases だけ
  if (existing instanceof Map) return existing as Map<string, Aliases>;
  const created = new Map<string, Aliases>();
  Reflect.set(globalThis, ALIASES, created);
  return created;
}

/** Aliases of the project's framework (Nuxt's `~/`, `#build`), for its stylesheets too. */
export function setStyleAliases(root: string, aliases: Aliases): void {
  styleAliases().set(root, aliases);
}

/** `id` with a framework alias at its start replaced by the folder or file it stands for. */
function withoutAlias(id: string, dir: string): string {
  // oxlint-disable-next-line no-restricted-syntax -- the first project that has the alias wins
  for (const [root, aliases] of styleAliases()) {
    if (dir !== root && !dir.startsWith(root + sep)) continue;
    const key = Object.keys(aliases)
      .filter((k) => id === k || id.startsWith(`${k}/`))
      .toSorted((a, b) => b.length - a.length)[0];
    if (key !== undefined) return join(aliases[key] ?? '', id.slice(key.length));
  }
  return id;
}

/** A path alias of the project's tsconfig.json (`@/styles/a.css`), which Bun resolves. */
function aliased(id: string, dir: string): string | undefined {
  try {
    return Bun.resolveSync(id, dir);
  } catch {
    return undefined;
  }
}

/**
 * The file `name` names from a stylesheet in `dir`. `variants` lists the paths a name may stand for,
 * best first (Sass: `a` → `a.scss`, `_a.scss`...). A bare name is a file next to the stylesheet
 * first, then one in a package (through the export conditions in `conditions`), then a tsconfig alias.
 */
function find(
  name: string,
  dir: string,
  variants: (path: string) => string[],
  conditions: readonly Condition[],
): string | undefined {
  const id = withoutAlias(name, dir);
  const pick = (path: string): string | undefined => variants(path).find(isFile);
  const near = pick(isAbsolute(id) ? id : join(dir, id));
  if (near !== undefined || isAbsolute(id) || /^\.{1,2}\//u.test(id)) return near;
  const { name: owner = '', sub = '' } = PACKAGE.exec(id)?.groups ?? {};
  const pkg = owner === '' ? undefined : packageDir(owner, dir);
  if (pkg !== undefined) {
    const manifest = packageEntries(pkg);
    const exported = variants(`.${sub}`)
      .map((v) => resolveExports(manifest.exports, v === '' ? '.' : v, conditions))
      .find((v) => v !== undefined && isFile(join(pkg, v)));
    if (exported !== undefined) return join(pkg, exported);
    const main = conditions.map((c) => manifest[c]).find((v) => v !== undefined);
    const inside = sub === '' && main !== undefined ? pick(join(pkg, main)) : undefined;
    const found = inside ?? pick(join(pkg, sub));
    if (found !== undefined) return found;
  }
  return variants(id)
    .map((v) => aliased(v, dir))
    .find((v) => v !== undefined && isFile(v));
}

const cssVariants = (path: string): string[] => [path, `${path}.css`, `${path}/index.css`];

/** The file of a CSS `@import`. */
export const findCss = (id: string, dir: string): string | undefined =>
  find(id, dir, cssVariants, ['style', 'default']);

const SASS_EXTENSION = /\.(?:scss|sass|css)$/u;

const named = (path: string): string[] => {
  const at = path.lastIndexOf('/') + 1;
  return [path, `${path.slice(0, at)}_${path.slice(at)}`];
};

/** The files a Sass `@use` / `@import` path may stand for: partials, extensions and index files. */
function sassVariants(fromImport: boolean): (path: string) => string[] {
  return (path) => {
    if (SASS_EXTENSION.test(path)) return named(path);
    // `a.import.scss` is what only `@import` loads
    const endings = ['.import.scss', '.import.sass', '.scss', '.sass', '.css'].slice(
      fromImport ? 0 : 2,
    );
    const names = [path, `${path}/index`].flatMap((p) => endings.map((ending) => `${p}${ending}`));
    // A package's own entry (`@use 'pkg'`) is looked up in its exports under its bare name
    return [...names.flatMap(named), path];
  };
}

/** `~pkg/file` is the older way to name a package; `~/file` is an alias (Nuxt's source folder). */
const withoutTilde = (id: string): string => id.replace(/^~(?!\/)/u, '');

/** The file of a Sass `@use` / `@forward` / `@import`. */
export const findSass = (id: string, dir: string, fromImport: boolean): string | undefined => {
  const file = find(withoutTilde(id), dir, sassVariants(fromImport), ['sass', 'style']);
  return file !== undefined && SASS_EXTENSION.test(file) ? file : undefined;
};

const lessVariants = (path: string): string[] =>
  /\.(?:less|css)$/u.test(path)
    ? [path]
    : [`${path}.less`, `${path}.css`, `${path}/index.less`, path];

/** The file of a Less `@import`; `~pkg/file` names a package, as in Sass. */
export const findLess = (id: string, dir: string): string | undefined =>
  find(withoutTilde(id), dir, lessVariants, ['less', 'style']);

const URL =
  /(?<head>(?<![\w-])url\(\s*)(?:"(?<dq>[^"\n]*)"|'(?<sq>[^'\n]*)'|(?<bare>[^"'()\s][^()\s]*))(?<tail>\s*\))/giu;
/** Not a file relative to the stylesheet: absolute, `data:`, `http:`, `#id`, or made by Sass / CSS. */
const NOT_RELATIVE = /^(?:[a-z][\w+.-]*:|[/#$~]|var\()|#\{/iu;
/** `~pkg/a.png` and `~@scope/pkg/a.png`: how webpack's loaders name a file of a package. */
const IN_PACKAGE = /^~[^/]+\//u;

/**
 * Rewrites the relative `url(...)`s of `css`, and those that name a package (`~pkg/a.png`);
 * `change` returns undefined to leave one alone.
 */
export function rewriteUrls(css: string, change: (url: string) => string | undefined): string {
  return css.replaceAll(URL, (whole: string, ...rest: unknown[]) => {
    const groups = rest.at(-1);
    if (!isRecord(groups)) return whole;
    const url = stringOr(groups['dq']) ?? stringOr(groups['sq']) ?? stringOr(groups['bare'], '');
    if (url === '' || (NOT_RELATIVE.test(url) && !IN_PACKAGE.test(url))) return whole;
    const next = change(url);
    if (next === undefined) return whole;
    return `${stringOr(groups['head'], '')}${JSON.stringify(next)}${stringOr(groups['tail'], '')}`;
  });
}

/** `file` as a `url()` of a stylesheet in `dir`. */
function urlOf(file: string, dir: string): string {
  const path = relative(dir, file).replaceAll('\\', '/');
  return path.startsWith('.') ? path : `./${path}`;
}

/** Makes the relative `url(...)`s of a file in `from` right for a stylesheet in `to`. */
export function rebaseUrls(css: string, from: string, to: string): string {
  if (from === to) return css;
  return rewriteUrls(css, (url) => (IN_PACKAGE.test(url) ? undefined : urlOf(join(from, url), to)));
}

/**
 * Finds the files of `url(...)`s that are not where the compiled stylesheet in `dir` says: in a
 * package (`~pkg/a.png`), or next to one of the `files` it was made from, for a path that Sass put
 * together (`url($fonts + 'a.woff2')`), as webpack's `resolve-url-loader` does for Angular.
 */
export function findUrls(css: string, dir: string, files: readonly string[]): string {
  const folders = [...new Set(files.map((file) => dirname(file)))];
  return rewriteUrls(css, (url) => {
    const path = url.replace(/[?#].*$/u, '');
    const query = url.slice(path.length);
    if (IN_PACKAGE.test(url)) {
      const { name = '', sub = '' } = PACKAGE.exec(path.slice(1))?.groups ?? {};
      const pkg = packageDir(name, dir);
      return pkg === undefined ? undefined : urlOf(join(pkg, sub), dir) + query;
    }
    if (isFile(join(dir, path))) return undefined;
    const found = folders.map((folder) => join(folder, path)).find((file) => isFile(file));
    return found === undefined ? undefined : urlOf(found, dir) + query;
  });
}
