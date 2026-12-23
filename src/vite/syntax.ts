/**
 * What Vite adds to JavaScript, turned into plain imports that Bun understands:
 * `import.meta.glob()`, `new URL('./logo.svg', import.meta.url)`, `new Worker(new URL(…))` and
 * dynamic imports of a path with variables. The imports go to the end of the module, so that every
 * line stays where it is.
 */
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

import { isRecord, stringArray, stringOr } from '../guards';
import { afterTypeArguments, closing } from '../plugins/brackets';
import { type Container, exists, scriptType } from './container';

const slashes = (path: string): string => path.replaceAll('\\', '/');

function relativeTo(dir: string, file: string): string {
  const path = slashes(relative(dir, file));
  return path.startsWith('.') ? path : `./${path}`;
}

/** The part of a pattern before its first special character, up to a slash: where to look. */
const staticPart = (pattern: string): string =>
  pattern.slice(0, pattern.search(/[*?{[(!]|$/u)).replace(/[^/]*$/u, '');

/** The files of `patterns` (absolute; `!` leaves files out), sorted. */
async function scan(patterns: readonly string[], hidden = false): Promise<string[]> {
  const leftOut = patterns.filter((p) => p.startsWith('!')).map((p) => new Bun.Glob(p.slice(1)));
  const found = new Set<string>();
  for (const pattern of patterns) {
    if (pattern.startsWith('!')) continue;
    const cwd = staticPart(pattern);
    const glob = new Bun.Glob(pattern.slice(cwd.length));
    try {
      // oxlint-disable-next-line no-await-in-loop -- 書いた順に集める
      for await (const name of glob.scan({ cwd, dot: hidden })) {
        const file = join(cwd, name);
        const skipped = !hidden && slashes(name).includes('node_modules/');
        if (!skipped && !leftOut.some((g) => g.match(slashes(file)))) found.add(file);
      }
    } catch {
      // The folder does not exist: no files, as in Vite
    }
  }
  return [...found].toSorted();
}

/** Literal arguments of a call: strings, lists and option objects. */
function literals(text: string, where: string): unknown[] {
  const quoted = text.replaceAll(/`(?<text>[^`$\\]*)`/gu, (_whole, inner: string) =>
    JSON.stringify(inner),
  );
  try {
    const value: unknown = Bun.JSON5.parse(`[${quoted}]`);
    return Array.isArray(value) ? value : [];
  } catch {
    throw new Error(`${where}: import.meta.glob() takes only literals, as in Vite`);
  }
}

type GlobOptions = {
  eager: boolean;
  name: string | undefined;
  query: string;
  hidden: boolean;
  base: string | undefined;
};

function globOptions(value: unknown): GlobOptions {
  const o = isRecord(value) ? value : {};
  const { query, as } = o;
  const text = isRecord(query)
    ? new URLSearchParams(Object.entries(query).map(([k, v]) => [k, v === true ? '' : String(v)]))
        .toString()
        .replaceAll(/[=](?=&|$)/gu, '')
    : stringOr(query, stringOr(as, ''));
  return {
    eager: o['eager'] === true,
    // `as: 'raw'` and `as: 'url'`, from before Vite 5, mean the default export
    name: stringOr(o['import'], as === undefined ? undefined : 'default'),
    query: text === '' || text.startsWith('?') ? text : `?${text}`,
    hidden: o['exhaustive'] === true,
    base: stringOr(o['base']),
  };
}

/** Code pieces found in a module, and the imports they need. */
class Rewriter {
  readonly #edits: { start: number; end: number; text: string }[] = [];
  readonly #imports: string[] = [];
  readonly code: string;

  constructor(code: string) {
    this.code = code;
  }

  /** Imports `spec` (`name` of it, or all) and returns the local name. */
  import(spec: string, name = 'default'): string {
    const local = `__vite_import_${String(this.#imports.length)}`;
    const what = name === '*' ? `* as ${local}` : `{ ${name} as ${local} }`;
    this.#imports.push(`import ${what} from ${JSON.stringify(slashes(spec))};`);
    return local;
  }

  replace(start: number, end: number, text: string): void {
    // The replaced lines stay, so that errors and coverage point at the right ones
    const lines = this.code.slice(start, end).replaceAll(/[^\n]/gu, '').length;
    this.#edits.push({ start, end, text: text + '\n'.repeat(lines) });
  }

  toString(): string {
    let out = this.code;
    for (const { start, end, text } of this.#edits.toSorted((a, b) => b.start - a.start))
      out = out.slice(0, start) + text + out.slice(end);
    return this.#imports.length === 0 ? out : `${out}\n;${this.#imports.join('')}\n`;
  }
}

/** True for a match in a comment line, which is left alone. */
const inComment = (code: string, at: number): boolean =>
  /^\s*(?:\/\/|\/?\*)/u.test(code.slice(code.lastIndexOf('\n', at - 1) + 1, at + 1)) ||
  /\/\/[^'"`\n]*$/u.test(code.slice(code.lastIndexOf('\n', at - 1) + 1, at));

const lazily = (file: string, name: string | undefined): string =>
  `() => import(${JSON.stringify(slashes(file))})${
    name === undefined || name === '*' ? '' : `.then((m) => m[${JSON.stringify(name)}])`
  }`;

async function globs(out: Rewriter, id: string, container: Container): Promise<void> {
  const { code } = out;
  const dir = isAbsolute(id) ? dirname(id) : container.project.root;
  const { root } = container.project;
  for (const m of code.matchAll(/\bimport\.meta\.glob(?=\s*[<(])/gu)) {
    if (inComment(code, m.index)) continue;
    const open = afterTypeArguments(code, m.index + m[0].length);
    const { end } = closing(code, open);
    if (code.charAt(open) !== '(' || end === -1) continue;
    const [first, second] = literals(code.slice(open + 1, end), id);
    const patterns = typeof first === 'string' ? [first] : (stringArray(first) ?? []);
    const options = globOptions(second);
    const base =
      options.base === undefined
        ? dir
        : options.base.startsWith('/')
          ? join(root, options.base)
          : resolve(dir, options.base);
    const absolute = patterns.map((pattern) => {
      const not = pattern.startsWith('!') ? '!' : '';
      const path = pattern.slice(not.length);
      if (path.startsWith('**')) return `${not}${path}`;
      if (path.startsWith('/')) return `${not}${slashes(join(root, path))}`;
      return `${not}${slashes(path.startsWith('.') ? join(base, path) : (container.alias(path) ?? join(base, path)))}`;
    });
    const relativeKeys = patterns.every((p) => /^[.!]/u.test(p));
    const key = (file: string): string => {
      if (options.base !== undefined || relativeKeys) return relativeTo(base, file);
      const path = slashes(relative(root, file));
      return path.startsWith('.') ? path : `/${path}`;
    };
    // oxlint-disable-next-line no-await-in-loop -- 1 つのファイルに数個
    const found = await scan(absolute, options.hidden);
    const files = found.filter((file) => file !== id);
    const entries = files.map((file) => {
      const spec = file + options.query;
      const value = options.eager
        ? out.import(spec, options.name ?? (options.query === '' ? '*' : 'default'))
        : lazily(spec, options.name ?? (options.query === '' ? undefined : 'default'));
      return `${JSON.stringify(key(file))}: ${value}`;
    });
    out.replace(m.index, end + 1, `({ ${entries.join(', ')} })`);
  }
}

type Variable = { files: string[]; dir: string; template: string };

/** The files a template with variables may name: `./img/${name}.png` → every `./img/*.png`. */
async function variable(
  template: string,
  id: string,
  container: Container,
): Promise<Variable | undefined> {
  const dir = dirname(id);
  const head = template.slice(0, template.indexOf('${'));
  const aliased = head.startsWith('.') ? undefined : container.alias(head);
  const start =
    aliased === undefined ? head : `${relativeTo(dir, aliased)}${head.endsWith('/') ? '/' : ''}`;
  // As in Vite: from a known folder, with an extension
  if (!/^\.{1,2}\//u.test(start) || !/\.\w+$/u.test(template)) return undefined;
  const whole = start.replaceAll(/\/{2,}/gu, '/') + template.slice(head.length);
  const pattern = whole
    .replaceAll(/\$\{(?:[^{}]|\{[^{}]*\})*\}/gu, '*')
    .replaceAll(/\*{2,}/gu, '*');
  const files = await scan([slashes(join(dir, pattern))]);
  return { files: files.filter((file) => file !== id), dir, template: whole };
}

const IMPORT_VARIABLE =
  /(?<![\w$.])import\(\s*(?:\/\*[\s\S]*?\*\/\s*)*`(?<template>[^`]*\$\{[^`]*)`\s*,?\s*\)/gu;

async function dynamicImports(out: Rewriter, id: string, container: Container): Promise<void> {
  for (const m of out.code.matchAll(IMPORT_VARIABLE)) {
    if (inComment(out.code, m.index)) continue;
    // oxlint-disable-next-line no-await-in-loop -- 1 つのファイルに数個
    const found = await variable(m.groups?.['template'] ?? '', id, container);
    if (found === undefined) continue;
    const entries = found.files.map(
      (file) => `${JSON.stringify(relativeTo(found.dir, file))}: ${lazily(file, undefined)}`,
    );
    out.replace(
      m.index,
      m.index + m[0].length,
      `((files, path) => files[path]?.() ?? Promise.reject(new Error('Unknown variable dynamic import: ' + path)))({ ${entries.join(', ')} }, \`${found.template}\`)`,
    );
  }
}

const NEW_URL =
  /(?<worker>\bnew\s+(?:Shared)?Worker\(\s*)?\bnew\s+URL\(\s*(?<q>['"`])(?<path>[^'"`]+)\k<q>\s*,\s*import\.meta\.url\s*,?\s*\)/gu;

async function urls(out: Rewriter, id: string, container: Container): Promise<void> {
  for (const m of out.code.matchAll(NEW_URL)) {
    const { worker = '', q = '', path = '' } = m.groups ?? {};
    if (inComment(out.code, m.index) || /^(?:\/|[a-z][\w+.-]*:)/iu.test(path)) continue;
    const start = m.index + worker.length;
    const end = m.index + m[0].length;
    if (q === '`' && path.includes('${')) {
      // oxlint-disable-next-line no-await-in-loop -- 1 つのファイルに数個
      const found = await variable(path, id, container);
      if (found === undefined) continue;
      const entries = found.files.map(
        (file) => `${JSON.stringify(relativeTo(found.dir, file))}: ${out.import(`${file}?url`)}`,
      );
      out.replace(
        start,
        end,
        `new URL(({ ${entries.join(', ')} })[\`${found.template}\`], document.baseURI)`,
      );
      continue;
    }
    const near = resolve(dirname(id), path);
    const file = exists(near) ? near : container.file(path, dirname(id));
    if (file === undefined || !exists(file)) continue;
    const script = worker !== '' && scriptType(file) !== undefined;
    const url = out.import(`${file}?${script ? 'worker&url' : 'url'}`);
    out.replace(start, end, `new URL(${url}, globalThis.document?.baseURI)`);
  }
}

const SPECIFIER = /(?<head>\bfrom\s*|\bimport\s*\(?\s*)(?<quote>["'])(?<spec>[^"'\n]+)\k<quote>/gu;

/**
 * Imports through an alias of the Vite config name their file. A resolver would find it too, but a
 * file that a plugin resolved loses the settings of its tsconfig.json in Bun 1.5, and the dev server
 * sends it again with every hot update of its importer. What Bun finds by itself (the same alias
 * in tsconfig `paths`) stays as written.
 */
export function directAliases(
  code: string,
  id: string,
  container: Container,
  native: (spec: string, dir: string) => string | undefined,
): string {
  if (container.project.aliases.length === 0) return code;
  const dir = isAbsolute(id) ? dirname(id) : container.project.root;
  return code.replaceAll(SPECIFIER, (whole: string, head: string, _quote: string, spec: string) => {
    if (container.alias(spec) === undefined) return whole;
    const file = container.file(spec, dir);
    return file === undefined || file === native(spec, dir)
      ? whole
      : head + JSON.stringify(slashes(file));
  });
}

const VITE_ONLY = /\bimport\.meta\.(?:glob|url)\b|\bimport\([^)'"]*`/u;

/** The module `id` with Vite's own syntax written out. */
export async function plainSyntax(code: string, id: string, container: Container): Promise<string> {
  if (!VITE_ONLY.test(code)) return code;
  const out = new Rewriter(code);
  await globs(out, id, container);
  await dynamicImports(out, id, container);
  await urls(out, id, container);
  return out.toString();
}
