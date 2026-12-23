import type { ArgTypes } from '../types';
import { finish } from './bulkProps';
/**
 * Reads TypeScript props types from source text for docgen: object types, `interface … extends`,
 * `&`, `Omit` / `Pick` / `Partial` / `Required` / `Readonly`, `PropsWithChildren`, aliases and
 * local imports (`./types`). Types from packages (`HTMLAttributes<…>`) are left out, as Storybook's
 * default prop filter does. The result has react-docgen-typescript's shape.
 */
import {
  aliasText,
  deeper,
  escapeRe,
  forgetPackageFiles,
  locate,
  readModule,
  substitute,
  typeEnd,
  type FileCtx,
  bodyStart,
  declarationRes,
} from './declarations';
import { enumType } from './enums';
import { observing, seenAgain, type Seen } from './observed';
import { describeType, jsDoc, matching, splitMembers, splitTop, stripComments } from './source';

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
  /** The file and type that declare it (read by the bulk filter, then dropped). */
  source?: string | undefined;
  parent?: string | undefined;
  /** Its JSDoc tags (only kept by `propsWithTags`). */
  tags?: Record<string, string[]> | undefined;
};

export type DocgenInfo = {
  displayName: string;
  description: string;
  props: Record<string, DocgenProp>;
  /** Vue: the events the component emits (Storybook lists them under "events"). */
  events?: Record<string, { description: string }> | undefined;
  /** Vue: the slots, and what `defineExpose` exposes ("slots" and "exposed" in Storybook). */
  slots?: Record<string, { description: string }> | undefined;
  exposed?: Record<string, { description: string }> | undefined;
};

/** Docgen that is arg types already (Svelte components, custom elements). */
export type ComponentDocInfo = { displayName: string; description: string; argTypes: ArgTypes };

type Props = Map<string, DocgenProp>;

/** `type Name<…> = …` or `interface Name<…> extends … { … }` in `ctx` (with `args` filled in). */
function declaredHere(name: string, here: FileCtx, args: readonly string[]): Props | undefined {
  const id = escapeRe(name);
  // what the declaration refers to counts one level deeper (recursive types end)
  const ctx = { ...here, depth: here.depth + 1, parent: name };
  const { alias: aliasRe, iface: ifaceRe } = declarationRes(id);
  const alias = aliasRe.exec(ctx.src);
  if (alias !== null) {
    const start = alias.index + alias[0].length;
    const text = ctx.src.slice(start, typeEnd(ctx.src, start));
    return typeProps(substitute(text, alias.groups?.['tp'] ?? '', args), ctx);
  }
  const iface = ifaceRe.exec(ctx.src);
  if (iface === null) return undefined;
  const after = iface.index + iface[0].length;
  const lt = /^\s*</u.exec(ctx.src.slice(after));
  const tpEnd = lt === null ? after : matching(ctx.src, after + lt[0].length - 1) + 1;
  const params = lt === null ? '' : ctx.src.slice(after + lt[0].length, tpEnd - 1);
  const open = bodyStart(ctx.src, tpEnd);
  if (open === -1) return undefined;
  const head = substitute(ctx.src.slice(tpEnd, open), params, args);
  const props: Props = new Map();
  const ext = /\bextends\b([\s\S]*)$/u.exec(head)?.[1];
  if (ext !== undefined) {
    for (const base of splitAtCommas(ext)) merge(props, typeProps(base, ctx));
  }
  const body = substitute(ctx.src.slice(open + 1, matching(ctx.src, open)), params, args);
  merge(props, members(body, ctx));
  return props;
}

/** Package declarations read so far (a copy is handed out), with what reading each looked at. */
const packageProps = new Map<string, { props?: Props | undefined; seen?: Seen }>();

/** Forgets everything read from packages, as a new process has (for tests that change packages). */
export function forgetPackages(): void {
  packageProps.clear();
  forgetPackageFiles();
}

/** The props of the type `name<args>`, declared here or in a module it comes from. */
function declaredProps(
  name: string,
  ctx: FileCtx,
  args: readonly string[] = [],
): Props | undefined {
  return locate(name, ctx, (n, c) => {
    if (!c.path.includes('/node_modules/')) return declaredHere(n, c, args);
    const key = `${c.path}\0${n}\0${args.join('\0')}`;
    const known = packageProps.get(key);
    let props = known?.props;
    if (known === undefined) {
      // Read from depth 0, so the result doesn't depend on how deep the first asker was; a type
      // that refers back to itself while being read finds nothing (the entry set first).
      packageProps.set(key, {});
      const read = observing(() => declaredHere(n, { ...c, depth: 0 }, args));
      packageProps.set(key, { props: read.value, seen: read.seen });
      props = read.value;
    } else seenAgain(known.seen);
    return props === undefined ? undefined : new Map(props);
  });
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
/** `declCtx`: where the type's name is declared (`import("x").Name<…>`); its arguments are read in `ctx`. */
function typeProps(type: string, ctx: FileCtx, declCtx: FileCtx = ctx): Props | undefined {
  const t = stripComments(type)
    .trim()
    .replace(/^\((?<inner>[\s\S]*)\)$/u, '$<inner>');
  // a conditional type (`C extends X ? A : B`) depends on its arguments: not followed
  if (/^[\w$.]+(?:<[^>]*>)?\s+extends\s/u.test(t)) return undefined;
  // split with the comments: they document the members of `A & { /** … */ b: string }`
  const parenthesized = /^\s*\((?<inner>[\s\S]*)\)\s*$/u.exec(type)?.groups?.['inner'] ?? type;
  const branches = splitTop(parenthesized, '|');
  if (branches.length > 1) return unionProps(branches.map((b) => typeProps(b, ctx)));
  const parts = splitTop(parenthesized, '&');
  if (parts.length > 1) {
    const props: Props = new Map();
    for (const p of parts) merge(props, typeProps(p, ctx));
    return props;
  }
  const indexed = /^\{(?<body>[\s\S]*)\}\s*\[\s*['"](?<key>[\w$]+)['"]\s*\]$/u.exec(t)?.groups;
  if (indexed !== undefined) {
    // `{ props: P; … }['props']` (a generic filled in with an object type) is P
    for (const { part } of splitMembers(indexed['body'] ?? '')) {
      const m = new RegExp(String.raw`^\s*${escapeRe(indexed['key'] ?? '')}\??\s*:`, 'u').exec(
        part,
      );
      if (m !== null) return typeProps(part.slice(m[0].length), ctx);
    }
    return undefined;
  }
  if (t.startsWith('{')) {
    // the members keep their doc comments
    const body = type.slice(type.indexOf('{'));
    return members(body.slice(1, matching(body, 0)), ctx);
  }
  const inline = /^import\(\s*['"](?<spec>[^'"]+)['"]\s*\)\.(?<rest>[\s\S]+)$/u.exec(t);
  if (inline?.groups !== undefined) {
    const target = readModule(ctx.path, inline.groups['spec'] ?? '');
    return target === undefined
      ? undefined
      : typeProps(inline.groups['rest'] ?? '', ctx, deeper(target, ctx));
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
      if (name.includes('.')) return undefined;
      const declared = declaredProps(name, declCtx, args);
      if (declared !== undefined || args.length === 0) return declared;
      // `Wrapper<C, ButtonProps>` that can't be followed: the props among its arguments
      const fromArgs = args
        .filter((a) => /^[\w$]+$/u.test(a))
        .map((a) => typeProps(a, ctx))
        .filter((p) => p !== undefined);
      if (fromArgs.length === 0) return undefined;
      const props: Props = new Map();
      for (const p of fromArgs) merge(props, p);
      return props;
    }
  }
}

/** `A | B`: the props every branch has (required if every branch requires it), as TypeScript. */
function unionProps(branches: readonly (Props | undefined)[]): Props | undefined {
  const known = branches.filter((b) => b !== undefined);
  const [first, ...rest] = known;
  if (first === undefined) return undefined;
  const props: Props = new Map();
  for (const [k, v] of first) {
    const others = rest.map((r) => r.get(k));
    if (others.some((o) => o === undefined)) continue;
    props.set(k, { ...v, required: v.required && others.every((o) => o?.required === true) });
  }
  return props;
}

/** A member typed with a local alias of a union (`status: OrderStatus`) shows the union, as Storybook does. */
function resolveAlias(type: DocgenType, ctx: FileCtx): DocgenType {
  if (type.raw !== type.name || !/^[A-Z][\w$]*$/u.test(type.name)) return type;
  const text = aliasText(type.name, ctx);
  if (text === undefined) return enumType(type, ctx);
  const resolved = describeType(text);
  return resolved.name === 'enum' ? resolved : type;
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
    // As react-docgen-typescript: a prop marked `@ignore` is not documented
    if (doc.tags['ignore'] !== undefined) continue;
    props.set(name, {
      ...(ctx.parent === undefined ? {} : { source: ctx.path, parent: ctx.parent }),
      required: m.groups['opt'] === undefined,
      description: doc.description,
      type: resolveAlias(describeType(typeText), ctx),
      ...(fallback === undefined || fallback === '' ? {} : { defaultValue: { value: fallback } }),
      ...(Object.keys(doc.tags).length === 0 ? {} : { tags: doc.tags }),
    });
  }
  return props;
}

/** The name of a type that is only a name (`Props`, `Props<T>`). */
const directName = (type: string): string | undefined =>
  /^(?:import\([^)]*\)\.)?(?<name>[\w$]+)\s*(?:<[\s\S]*>)?$/u.exec(stripComments(type).trim())
    ?.groups?.['name'];

/** The props of a type written in `src` (a file at `path`): `{ … }`, a name, `A & B`, … */
export function propsOfTypeMap(type: string, src: string, path: string): Map<string, DocgenProp> {
  const props = typeProps(type, { path, src, depth: 0 }) ?? new Map<string, DocgenProp>();
  return finish(props, directName(type));
}

/**
 * The same with each prop's JSDoc tags and the file that declares it, or undefined when the type
 * can't be followed (it comes from a package).
 */
export function propsWithTags(
  type: string,
  src: string,
  path: string,
): Map<string, DocgenProp> | undefined {
  const props = typeProps(type, { path, src, depth: 0 });
  return props === undefined ? undefined : finish(props, directName(type), true);
}

export function propsOfType(type: string, src: string, path: string): Record<string, DocgenProp> {
  return Object.fromEntries(propsOfTypeMap(type, src, path));
}
