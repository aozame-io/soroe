/** How stylesheets find the files they name: `@import`, `@use` and `url()`. */
// oxlint-disable node/no-sync -- postcss-import と Sass の解決は同期で 1 つずつ答える
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';

import { packageDir, resolveExports } from '../bundler/singleCopy';
import { isRecord, stringOr } from '../guards';

export const isFile = (path: string): boolean =>
  existsSync(path) && statSync(path, { throwIfNoEntry: false })?.isFile() === true;

const PACKAGE = /^(?<name>(?:@[^/]+\/)?[^/@][^/]*)(?<sub>\/.*)?$/u;

function manifestOf(dir: string): Record<string, unknown> {
  const manifest: unknown = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  return isRecord(manifest) ? manifest : {};
}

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
  conditions: readonly string[],
): string | undefined {
  const id = withoutAlias(name, dir);
  const pick = (path: string): string | undefined => variants(path).find(isFile);
  const near = pick(isAbsolute(id) ? id : join(dir, id));
  if (near !== undefined || isAbsolute(id) || /^\.{1,2}\//u.test(id)) return near;
  const { name: owner = '', sub = '' } = PACKAGE.exec(id)?.groups ?? {};
  const pkg = owner === '' ? undefined : packageDir(owner, dir);
  if (pkg !== undefined) {
    const manifest = manifestOf(pkg);
    const exported = variants(`.${sub}`)
      .map((v) => resolveExports(manifest['exports'], v === '' ? '.' : v, conditions))
      .find((v) => v !== undefined && isFile(join(pkg, v)));
    if (exported !== undefined) return join(pkg, exported);
    const main = conditions.map((c) => stringOr(manifest[c])).find((v) => v !== undefined);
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

/** Rewrites the relative `url(...)`s of `css`; `change` returns undefined to leave one alone. */
export function rewriteUrls(css: string, change: (url: string) => string | undefined): string {
  return css.replaceAll(URL, (whole: string, ...rest: unknown[]) => {
    const groups = rest.at(-1);
    if (!isRecord(groups)) return whole;
    const url = stringOr(groups['dq']) ?? stringOr(groups['sq']) ?? stringOr(groups['bare'], '');
    if (url === '' || NOT_RELATIVE.test(url)) return whole;
    const next = change(url);
    if (next === undefined) return whole;
    return `${stringOr(groups['head'], '')}${JSON.stringify(next)}${stringOr(groups['tail'], '')}`;
  });
}

/** Makes the relative `url(...)`s of a file in `from` right for a stylesheet in `to`. */
export function rebaseUrls(css: string, from: string, to: string): string {
  if (from === to) return css;
  return rewriteUrls(css, (url) => {
    const path = relative(to, join(from, url)).replaceAll('\\', '/');
    return path.startsWith('.') ? path : `./${path}`;
  });
}
