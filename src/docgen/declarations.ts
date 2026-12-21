/**
 * Finding declarations for docgen: reads the modules a file imports (project files and the
 * `.d.ts` files of packages), follows `import { … }`, `export { … } from` and `export * from` to the
 * file that declares a name, and fills in a generic declaration's type parameters.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { isRecord } from '../guards';
import { matching, skipTrivia, splitMembers, stripComments } from './source';

/** A file being read; `parent`: the declaration whose members are read. */
export type FileCtx = { path: string; src: string; depth: number; parent?: string | undefined };

/** `target` read on behalf of `from` (one level deeper). */
export const deeper = (target: FileCtx, from: FileCtx): FileCtx => ({
  ...target,
  depth: from.depth + 1,
});

/** How many modules deep a name is followed (a package's index re-exports a few levels down). */
const MAX_DEPTH = 12;
const EXTENSIONS = [
  '.ts',
  '.tsx',
  '.d.ts',
  '.d.mts',
  '/index.ts',
  '/index.tsx',
  '/index.d.ts',
  '/index.d.mts',
  '',
];

/** Package files don't change while the process runs (dev watches the project only). */
const packageFiles = new Map<string, string | null>();

/** Told of every project file docgen reads (the compile cache lists them with its entry). */
let onRead: ((path: string) => void) | undefined;

/** Runs `run` with `record` told of the project files it reads (including ones that don't exist). */
export function recordingReads<T>(record: (path: string) => void, run: () => T): T {
  const before = onRead;
  onRead = record;
  try {
    return run();
  } finally {
    onRead = before;
  }
}

function readText(path: string): string | undefined {
  const inPackage = path.includes('/node_modules/');
  if (!inPackage) onRead?.(path);
  const cached = inPackage ? packageFiles.get(path) : undefined;
  if (cached !== undefined) return cached ?? undefined;
  let text: string | undefined;
  try {
    // oxlint-disable-next-line node/no-sync -- 型をたどる処理は同期（宣言ファイルを数個読むだけ、パッケージのものはキャッシュ）
    text = readFileSync(path, 'utf8');
  } catch {
    text = undefined;
  }
  if (inPackage) packageFiles.set(path, text ?? null);
  return text;
}

/**
 * The module `spec` imported from `fromPath`, or undefined. A package is followed only from inside
 * a package (`import("@scope/core").X` in a declaration file); a project file's types from packages
 * (`HTMLAttributes`) are left out, as Storybook's default prop filter does.
 */
export function readModule(fromPath: string, spec: string): FileCtx | undefined {
  if (!spec.startsWith('.')) {
    const entry = fromPath.includes('/node_modules/')
      ? typesEntry(spec, dirname(fromPath))
      : undefined;
    return entry === undefined ? undefined : readFile(entry);
  }
  const base = join(dirname(fromPath), spec.replace(/\.(?:[cm]?js|[jt]sx?)$/u, ''));
  const known = resolvedModules.get(base);
  if (known !== undefined) return readFile(known);
  for (const ext of EXTENSIONS) {
    const src = readText(base + ext);
    if (src === undefined) continue;
    if (base.includes('/node_modules/')) resolvedModules.set(base, base + ext);
    return { path: base + ext, src, depth: 0 };
  }
  return undefined;
}

/** Package module paths (without extension) → the file they resolved to. */
const resolvedModules = new Map<string, string>();

/** Reads a file by path (the entry of a lookup). */
export function readFile(path: string): FileCtx | undefined {
  const src = readText(path);
  return src === undefined ? undefined : { path, src, depth: 0 };
}

type Exports = string | { [key: string]: Exports } | null | undefined;

/** The declaration file of `exp` (an `exports` entry): its `types`, else its conditions'. */
function typesOf(exp: Exports): string | undefined {
  if (typeof exp === 'string') return /\.d\.[cm]?ts$/u.test(exp) ? exp : undefined;
  if (exp === null || exp === undefined) return undefined;
  for (const key of ['types', 'import', 'default', 'require']) {
    const found = typesOf(exp[key]);
    if (found !== undefined) return found;
  }
  return undefined;
}

function readJson(path: string): Record<string, unknown> | undefined {
  try {
    // oxlint-disable-next-line node/no-sync -- package.json を 1 つ読むだけ（結果はキャッシュ）
    const value: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

const entries = new Map<string, string | undefined>();

/** The declaration file `spec` (a package import) resolves to from `fromDir`. */
export function typesEntry(spec: string, fromDir: string): string | undefined {
  const key = `${fromDir}\0${spec}`;
  if (entries.has(key)) return entries.get(key);
  let found: string | undefined;
  try {
    // oxlint-disable-next-line node/no-sync -- ストーリーの import を 1 つずつ解決するだけ
    const resolved = Bun.resolveSync(spec, fromDir);
    const base = resolved.replace(/\.[cm]?[jt]sx?$/u, '');
    // oxlint-disable-next-line node/no-sync -- 型定義の候補を 3 つ見るだけ（結果はキャッシュ）
    found = ['.d.mts', '.d.ts', '.d.cts'].map((e) => base + e).find((p) => existsSync(p));
    for (let dir = dirname(resolved); found === undefined && dir.includes('node_modules');) {
      const pkg = readJson(join(dir, 'package.json'));
      const name = pkg?.['name'];
      if (typeof name === 'string' && (spec === name || spec.startsWith(`${name}/`))) {
        const sub = `.${spec.slice(name.length)}`;
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- package.json の exports
        const exp = pkg?.['exports'] as Exports;
        const main = typeof exp === 'object' && exp !== null && sub in exp ? exp[sub] : undefined;
        const types =
          typesOf(main ?? (sub === '.' && typeof exp === 'string' ? exp : undefined)) ??
          (sub === '.'
            ? [pkg?.['types'], pkg?.['typings']].find((t) => typeof t === 'string')
            : undefined);
        found = typeof types === 'string' ? join(dir, types) : undefined;
        break;
      }
      const up = dirname(dir);
      if (up === dir) break;
      dir = up;
    }
  } catch {
    found = undefined;
  }
  entries.set(key, found);
  return found;
}

/** Whether `src[j]` follows a name (`Name<`, a type argument list), looking back to `from`. */
function afterName(src: string, from: number, j: number): boolean {
  let k = j - 1;
  while (k >= from && /\s/u.test(src[k] ?? '')) k -= 1;
  return k >= from && /[\w$]/u.test(src[k] ?? '');
}

/** Index after the type expression starting at `i` (ends at a top-level `;` or a final line break). */
export function typeEnd(src: string, i: number): number {
  let j = i;
  while (j < src.length) {
    const skipped = skipTrivia(src, j);
    if (skipped !== j) {
      j = skipped;
      continue;
    }
    const c = src[j] ?? '';
    if (c === '(' || c === '[' || c === '{' || (c === '<' && afterName(src, i, j))) {
      j = matching(src, j) + 1;
      continue;
    }
    if (c === ';') return j;
    if (c === '\n') {
      const before = stripComments(src.slice(i, j)).trimEnd();
      const after = src.slice(j + 1).trimStart();
      const goesOn = /(?:[|&=,(<:]|=>)$/u.test(before) || /^(?:[|&]|=>)/u.test(after);
      if (before !== '' && !goesOn) return j;
    }
    j += 1;
  }
  return j;
}

export const escapeRe = (s: string): string => s.replaceAll(/[$.]/gu, String.raw`\$&`);

const NAMED = /(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/gu;
const STAR = /export\s+(?:type\s+)?\*\s+from\s*['"]([^'"]+)['"]/gu;
const DECLARED =
  /(?:^|\n)[ \t]*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:interface|type|const|let|var|function|class|enum|namespace)\s+([\w$]+)/gu;

/** What a module declares, imports and re-exports (kept per file for package files). */
type ModuleNames = {
  declared: Set<string>;
  named: Map<string, { imported: string; spec: string }>;
  stars: string[];
};

/** By file, with the text they were read from (a project file is read again when it changes). */
const fileNames = new Map<string, { src: string; names: ModuleNames }>();

function moduleNames(ctx: FileCtx): ModuleNames {
  const cached = fileNames.get(ctx.path);
  if (cached?.src === ctx.src) return cached.names;
  const declared = new Set([...ctx.src.matchAll(DECLARED)].map((m) => m[1] ?? ''));
  if (/\bexport\s+default\b/u.test(ctx.src)) declared.add('default');
  const named = new Map<string, { imported: string; spec: string }>();
  for (const m of ctx.src.matchAll(NAMED)) {
    for (const item of (m[1] ?? '').split(',')) {
      const [imported = '', local = imported] = item
        .replace(/^\s*type\s+/u, '')
        .split(/\s+as\s+/u)
        .map((x) => x.trim());
      if (local !== '' && !named.has(local)) named.set(local, { imported, spec: m[2] ?? '' });
    }
  }
  const names = { declared, named, stars: [...ctx.src.matchAll(STAR)].map((m) => m[1] ?? '') };
  fileNames.set(ctx.path, { src: ctx.src, names });
  return names;
}

/**
 * `find(name, ctx)` in the file that declares `name`: `ctx`, else the module that `ctx` imports or
 * re-exports it from (`import { A as name }`, `export { name } from`, `export * from`).
 */
export function locate<T>(
  name: string,
  ctx: FileCtx,
  find: (name: string, ctx: FileCtx) => T | undefined,
): T | undefined {
  if (ctx.depth > MAX_DEPTH) return undefined;
  const names = moduleNames(ctx);
  if (names.declared.has(name)) {
    const here = find(name, ctx);
    if (here !== undefined) return here;
  }
  const via = names.named.get(name);
  if (via !== undefined) {
    const target = readModule(ctx.path, via.spec);
    return target === undefined ? undefined : locate(via.imported, deeper(target, ctx), find);
  }
  for (const spec of names.stars) {
    const target = readModule(ctx.path, spec);
    const found = target === undefined ? undefined : locate(name, deeper(target, ctx), find);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** `<P extends X = D, Q>` → the parameter names and their defaults. */
export function typeParams(text: string): { name: string; fallback?: string }[] {
  return splitMembers(text.replaceAll('\n', ' ')).map(({ part }) => {
    const m = /^\s*(?<name>[\w$]+)(?:\s+extends\s+[\s\S]*?)?(?:\s*=(?<d>[\s\S]+))?$/u.exec(part);
    const fallback = m?.groups?.['d']?.trim();
    const param: { name: string; fallback?: string } = { name: m?.groups?.['name'] ?? '' };
    if (fallback !== undefined) param.fallback = fallback;
    return param;
  });
}

/** `text` with the type parameters replaced by the arguments (or their defaults). */
export function substitute(text: string, params: string, args: readonly string[]): string {
  let out = text;
  for (const [i, p] of typeParams(params).entries()) {
    const value = args[i] ?? p.fallback;
    if (p.name === '' || value === undefined) continue;
    out = out.replaceAll(
      new RegExp(String.raw`(?<![\w$.'"])${escapeRe(p.name)}(?![\w$'"])`, 'gu'),
      value,
    );
  }
  return out;
}

/** The right-hand side of `type Name = …` (here or where it is imported from), or undefined. */
export function aliasText(name: string, ctx: FileCtx): string | undefined {
  return locate(name, ctx, (n, c) => {
    const alias = new RegExp(
      String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?type\s+${escapeRe(n)}\b\s*=`,
      'u',
    ).exec(c.src);
    if (alias === null) return undefined;
    const start = alias.index + alias[0].length;
    return c.src.slice(start, typeEnd(c.src, start));
  });
}
