/**
 * Reads TypeScript props types from source text for docgen: object types, `interface … extends`,
 * `&`, `Omit` / `Pick` / `Partial` / `Required` / `Readonly`, `PropsWithChildren`, aliases and
 * local imports (`./types`). Types from packages (`HTMLAttributes<…>`) are left out, as Storybook's
 * default prop filter does. The result has react-docgen-typescript's shape.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import {
  describeType,
  jsDoc,
  matching,
  skipTrivia,
  splitMembers,
  splitTop,
  stripComments,
} from './source';

export type DocgenType = {
  name: string;
  raw?: string | undefined;
  value?: DocgenType[] | { value: string }[] | undefined;
};

export type DocgenProp = {
  required: boolean;
  description: string;
  type: DocgenType;
  defaultValue?: { value: string } | undefined;
};

export type DocgenInfo = {
  displayName: string;
  description: string;
  props: Record<string, DocgenProp>;
  /** Vue: the events the component emits (Storybook lists them under "events"). */
  events?: Record<string, { description: string }> | undefined;
};

type Props = Map<string, DocgenProp>;

type FileCtx = { path: string; src: string; depth: number };

const MAX_DEPTH = 6;
const EXTENSIONS = ['.ts', '.tsx', '.d.ts', '/index.ts', '/index.tsx', ''];

function readModule(fromPath: string, spec: string): FileCtx | undefined {
  if (!spec.startsWith('.')) return undefined;
  const base = join(dirname(fromPath), spec.replace(/\.[jt]sx?$/u, ''));
  for (const ext of EXTENSIONS) {
    try {
      const path = base + ext;
      // oxlint-disable-next-line node/no-sync -- 型をたどる処理は同期（数 KB のファイルを数個読むだけ）
      return { path, src: readFileSync(path, 'utf8'), depth: 0 };
    } catch {
      // try the next extension
    }
  }
  return undefined;
}

/** Index after the type expression starting at `i` (ends at a top-level `;` or a final line break). */
function typeEnd(src: string, i: number): number {
  let j = i;
  while (j < src.length) {
    const skipped = skipTrivia(src, j);
    if (skipped !== j) {
      j = skipped;
      continue;
    }
    const c = src[j] ?? '';
    if (c === '(' || c === '[' || c === '{' || (c === '<' && /[\w$]\s*$/u.test(src.slice(i, j)))) {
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

const escapeRe = (s: string): string => s.replaceAll(/[$.]/gu, String.raw`\$&`);

/** `type Name = …` or `interface Name extends … { … }` in `ctx`, followed into imports. */
function declaredProps(name: string, ctx: FileCtx): Props | undefined {
  if (ctx.depth > MAX_DEPTH) return undefined;
  const id = escapeRe(name);
  const alias = new RegExp(
    String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?type\s+${id}\b\s*(?:<[^=]*>)?\s*=`,
    'u',
  ).exec(ctx.src);
  if (alias !== null) {
    const start = alias.index + alias[0].length;
    return typeProps(ctx.src.slice(start, typeEnd(ctx.src, start)), ctx);
  }
  const iface = new RegExp(
    String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?interface\s+${id}\b`,
    'u',
  ).exec(ctx.src);
  if (iface !== null) {
    const open = ctx.src.indexOf('{', iface.index + iface[0].length);
    if (open === -1) return undefined;
    const head = ctx.src.slice(iface.index + iface[0].length, open);
    const props: Props = new Map();
    const ext = /\bextends\b([\s\S]*)$/u.exec(head)?.[1];
    if (ext !== undefined) {
      for (const base of splitAtCommas(ext)) merge(props, typeProps(base, ctx));
    }
    merge(props, members(ctx.src.slice(open + 1, matching(ctx.src, open)), ctx));
    return props;
  }
  return importedProps(name, ctx);
}

function importedProps(name: string, ctx: FileCtx): Props | undefined {
  const id = escapeRe(name);
  // import { A, B as Name } from './x'   /   export { Name } from './x'
  const named = /(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/gu;
  for (const m of ctx.src.matchAll(named)) {
    for (const item of (m[1] ?? '').split(',')) {
      const [imported = '', local = imported] = item
        .replace(/^\s*type\s+/u, '')
        .split(/\s+as\s+/u)
        .map((s) => s.trim());
      if (local !== name) continue;
      const target = readModule(ctx.path, m[2] ?? '');
      return target === undefined
        ? undefined
        : declaredProps(imported, { ...target, depth: ctx.depth + 1 });
    }
  }
  if (!new RegExp(String.raw`\b${id}\b`, 'u').test(ctx.src)) return undefined;
  for (const m of ctx.src.matchAll(/export\s+\*\s+from\s*['"]([^'"]+)['"]/gu)) {
    const target = readModule(ctx.path, m[1] ?? '');
    const found =
      target === undefined ? undefined : declaredProps(name, { ...target, depth: ctx.depth + 1 });
    if (found !== undefined) return found;
  }
  return undefined;
}

export function splitAtCommas(text: string): string[] {
  return splitMembers(text.replaceAll('\n', ' '))
    .map((p) => p.part.trim())
    .filter((p) => p !== '');
}

function merge(into: Props, from: Props | undefined): void {
  if (from === undefined) return;
  for (const [k, v] of from) into.set(k, v);
}

/** Literal names in `'a' | 'b'` (the keys of `Omit` / `Pick`). */
const keyNames = (text: string): string[] =>
  splitTop(text, '|').map((k) => k.replaceAll(/^['"]|['"]$/gu, ''));

/** The props a type expression stands for. */
function typeProps(type: string, ctx: FileCtx): Props | undefined {
  const t = stripComments(type)
    .trim()
    .replace(/^\((?<inner>[\s\S]*)\)$/u, '$<inner>');
  const parts = splitTop(t, '&');
  if (parts.length > 1) {
    const props: Props = new Map();
    for (const p of parts) merge(props, typeProps(p, ctx));
    return props;
  }
  if (t.startsWith('{')) {
    // the members keep their doc comments
    const body = type.slice(type.indexOf('{'));
    return members(body.slice(1, matching(body, 0)), ctx);
  }
  const generic = /^(?:React\.)?(?<name>[\w$.]+)\s*(?:<(?<args>[\s\S]*)>)?$/u.exec(t);
  if (generic?.groups === undefined) return undefined;
  const name = generic.groups['name'] ?? '';
  const args = splitAtCommas(generic.groups['args'] ?? '');
  const inner = (): Props | undefined =>
    args[0] === undefined ? undefined : typeProps(args[0], ctx);
  switch (name) {
    case 'Partial':
    case 'Required':
    case 'Readonly': {
      const props = inner();
      if (props === undefined || name === 'Readonly') return props;
      return new Map([...props].map(([k, v]) => [k, { ...v, required: name === 'Required' }]));
    }
    case 'Omit':
    case 'Pick': {
      const props = inner();
      if (props === undefined) return undefined;
      const keys = new Set(keyNames(args[1] ?? ''));
      return new Map([...props].filter(([k]) => keys.has(k) === (name === 'Pick')));
    }
    case 'PropsWithChildren': {
      const props = inner() ?? new Map<string, DocgenProp>();
      props.set('children', { required: false, description: '', type: { name: 'ReactNode' } });
      return props;
    }
    default: {
      return name.includes('.') ? undefined : declaredProps(name, ctx);
    }
  }
}

/** A member typed with a local alias of a union (`status: OrderStatus`) shows the union, as Storybook does. */
function resolveAlias(type: DocgenType, ctx: FileCtx): DocgenType {
  if (type.raw !== type.name || !/^[A-Z][\w$]*$/u.test(type.name)) return type;
  const text = aliasText(type.name, ctx);
  if (text === undefined) return type;
  const resolved = describeType(text);
  return resolved.name === 'enum' || resolved.name === 'union' ? resolved : type;
}

/** The right-hand side of `type Name = …`, here or in a local import. */
function aliasText(name: string, ctx: FileCtx): string | undefined {
  if (ctx.depth > MAX_DEPTH) return undefined;
  const alias = new RegExp(
    String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?type\s+${escapeRe(name)}\b\s*=`,
    'u',
  ).exec(ctx.src);
  if (alias !== null) {
    const start = alias.index + alias[0].length;
    return ctx.src.slice(start, typeEnd(ctx.src, start));
  }
  for (const m of ctx.src.matchAll(
    /(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/gu,
  )) {
    for (const item of (m[1] ?? '').split(',')) {
      const [imported = '', local = imported] = item
        .replace(/^\s*type\s+/u, '')
        .split(/\s+as\s+/u)
        .map((x) => x.trim());
      if (local !== name) continue;
      const target = readModule(ctx.path, m[2] ?? '');
      return target === undefined
        ? undefined
        : aliasText(imported, { ...target, depth: ctx.depth + 1 });
    }
  }
  for (const m of ctx.src.matchAll(/export\s+\*\s+from\s*['"]([^'"]+)['"]/gu)) {
    const target = readModule(ctx.path, m[1] ?? '');
    const found =
      target === undefined ? undefined : aliasText(name, { ...target, depth: ctx.depth + 1 });
    if (found !== undefined) return found;
  }
  return undefined;
}

/** The members of an object type's body: `name?: type`, `method(): type`, with doc comments. */
function members(body: string, ctx: FileCtx): Props {
  const props: Props = new Map();
  for (const { part } of splitMembers(body)) {
    const trimmed = part.trimStart();
    const lead = part.length - trimmed.length;
    const code = stripComments(trimmed).trimStart();
    const m = /^(?:readonly\s+)?(?<q>['"]?)(?<name>[\w$-]+)\k<q>(?<opt>\?)?\s*(?<kind>[(:<])/u.exec(
      code,
    );
    if (m?.groups === undefined) continue;
    const name = m.groups['name'] ?? '';
    const typeText = m.groups['kind'] === ':' ? code.slice(m[0].length) : 'Function';
    const at = part.indexOf(code.slice(0, 20), lead);
    const doc = jsDoc(part, at === -1 ? lead : at);
    // `@default x` is the default when destructuring gives none (TypeScript reads it the same way)
    const fallback = doc.tags['default']?.[0];
    props.set(name, {
      required: m.groups['opt'] === undefined,
      description: doc.description,
      type: resolveAlias(describeType(typeText), ctx),
      ...(fallback === undefined || fallback === '' ? {} : { defaultValue: { value: fallback } }),
    });
  }
  return props;
}

/** The props of a type written in `src` (a file at `path`): `{ … }`, a name, `A & B`, … */
export function propsOfTypeMap(type: string, src: string, path: string): Map<string, DocgenProp> {
  return typeProps(type, { path, src, depth: 0 }) ?? new Map<string, DocgenProp>();
}

export function propsOfType(type: string, src: string, path: string): Record<string, DocgenProp> {
  return Object.fromEntries(propsOfTypeMap(type, src, path));
}
