/**
 * Finding declarations for docgen: reads the modules a file imports (project files and the
 * `.d.ts` files of packages), follows `import { … }`, `export { … } from` and `export * from` to the
 * file that declares a name, and fills in a generic declaration's type parameters.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { observeFile, type FileRead } from './observed';
import { packageMemos } from './packageMemos';
import { aliased, typesEntry } from './packageTypes';
import { afterName, matching, skipTrivia, splitMembers, stripComments } from './source';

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
/** A project's JavaScript modules, whose JSDoc says the types. */
const SCRIPTS = ['.js', '.jsx', '.mjs', '/index.js'];

/** Package files don't change while the process runs (dev watches the project only). */
const packageFiles = new Map<string, FileRead>();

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

/** A file as docgen sees it (a package's file as it was when first read), with no note taken. */
export function fileNow(path: string): FileRead {
  const inPackage = path.includes('/node_modules/');
  const cached = inPackage ? packageFiles.get(path) : undefined;
  if (cached !== undefined) return cached;
  let text: string | undefined;
  try {
    // oxlint-disable-next-line node/no-sync -- 型をたどる処理は同期（宣言ファイルを数個読むだけ、パッケージのものはキャッシュ）
    text = readFileSync(path, 'utf8');
  } catch {
    text = undefined;
  }
  const read = { path, text };
  if (inPackage) packageFiles.set(path, read);
  return read;
}

function readText(path: string): string | undefined {
  if (!path.includes('/node_modules/')) onRead?.(path);
  const read = fileNow(path);
  observeFile(read);
  return read.text;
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
      : aliased(spec, dirname(fromPath));
    return entry === undefined ? undefined : readFile(entry);
  }
  const base = join(dirname(fromPath), spec.replace(/\.(?:[cm]?js|[jt]sx?)$/u, ''));
  const inPackage = base.includes('/node_modules/');
  const exts = inPackage ? EXTENSIONS : [...EXTENSIONS, ...SCRIPTS];
  const known = resolvedModules.get(base);
  if (known !== undefined) {
    // the files that were looked for before this one count as looked at, for whoever is watching
    known.missed.forEach((read) => {
      observeFile(read);
    });
    return readFile(known.path);
  }
  const missed: FileRead[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- the first extension that exists wins, and the rest are not looked for on the disk
  for (const ext of exts) {
    if (!inPackage) onRead?.(base + ext);
    const read = fileNow(base + ext);
    observeFile(read);
    if (read.text === undefined) {
      missed.push(read);
      continue;
    }
    if (inPackage) resolvedModules.set(base, { path: read.path, missed });
    return { path: read.path, src: read.text, depth: 0 };
  }
  return undefined;
}

/** Package module paths (without extension) → the file they resolved to and the ones tried before it. */
const resolvedModules = new Map<string, { path: string; missed: FileRead[] }>();

packageMemos.push(packageFiles, resolvedModules);

/** Reads a file by path (the entry of a lookup). */
export function readFile(path: string): FileCtx | undefined {
  const src = readText(path);
  return src === undefined ? undefined : { path, src, depth: 0 };
}

/** Index after the type expression starting at `i` (ends at a top-level `;` or a final line break). */
export function typeEnd(src: string, i: number): number {
  let j = i;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets, strings and comments
  while (j < src.length) {
    const skipped = skipTrivia(src, j);
    if (skipped !== j) {
      j = skipped;
      continue;
    }
    const c = src[j] ?? '';
    if (c === '(' || c === '[' || c === '{' || (c === '<' && afterName(src, j, i))) {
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
  /(?:^|\n)[ \t]*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:interface|type|const|let|var|function|class|enum|namespace)\s+([\w$]+)/gu;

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
  [...ctx.src.matchAll(NAMED)].forEach((m) => {
    (m[1] ?? '').split(',').forEach((item) => {
      const [imported = '', local = imported] = item
        .replace(/^\s*type\s+/u, '')
        .split(/\s+as\s+/u)
        .map((x) => x.trim());
      if (local !== '' && !named.has(local)) named.set(local, { imported, spec: m[2] ?? '' });
    });
  });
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
  // oxlint-disable-next-line no-restricted-syntax -- the first `export *` that has the name wins, and the files of the rest are not read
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
  typeParams(params).forEach((p, i) => {
    const value = args[i] ?? p.fallback;
    if (p.name === '' || value === undefined) return;
    out = out.replaceAll(
      new RegExp(String.raw`(?<![\w$.'"])${escapeRe(p.name)}(?![\w$'"])`, 'gu'),
      value,
    );
  });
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

/** The `{` of an interface body, after its `extends` list (whose type arguments may hold `{`). */
export function bodyStart(src: string, from: number): number {
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets, strings and comments
  for (let i = from; i < src.length; i += 1) {
    const skipped = skipTrivia(src, i);
    if (skipped !== i) i = skipped - 1;
    else if (src[i] === '<' || src[i] === '(') i = matching(src, i);
    else if (src[i] === '{') return i;
  }
  return -1;
}

/** A type parameter list and what is in it: defaults (`= string`), arrows and nested `<…>` too. */
export const TYPE_PARAMS = String.raw`<(?<tp>(?:=>|[^<>]|<(?:=>|[^<>]|<(?:=>|[^<>])*>)*>)*)>`;

/** The patterns finding `type Name` / `interface Name` (built once per name: they are asked for often). */
const declarationPatterns = new Map<string, { alias: RegExp; iface: RegExp }>();
export function declarationRes(id: string): { alias: RegExp; iface: RegExp } {
  let found = declarationPatterns.get(id);
  if (found === undefined) {
    found = {
      alias: new RegExp(
        String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?type\s+${id}\b\s*(?:${TYPE_PARAMS})?\s*=`,
        'u',
      ),
      iface: new RegExp(
        String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?interface\s+${id}\b`,
        'u',
      ),
    };
    declarationPatterns.set(id, found);
  }
  return found;
}
