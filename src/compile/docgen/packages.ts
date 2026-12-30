/**
 * Docgen for components that packages export (a design system in node_modules), read from the
 * package's type declarations (`.d.ts`) as Storybook reads them with TypeScript: the props of
 * `declare function X(props: P)`, of `declare const X: FC<P>` / `ForwardRefExoticComponent<P>` /
 * `MemoExoticComponent<…>`, and of call signatures (`(<C>(props: Polymorphic<C, P>) => …) & …`).
 */
import {
  matching,
  skipTrivia,
  splitMembers,
  splitTop,
  stripComments,
} from '../../shared/docgen/source';
import {
  escapeRe,
  locate,
  readFile,
  readModule,
  substitute,
  TYPE_PARAMS,
  typeEnd,
  type FileCtx,
} from './declarations';
import { jsDoc } from './jsDoc';
import { typesEntry } from './packageTypes';
import type { ComponentDoc } from './react';
import { propsOfTypeMap, splitAtCommas, type DocgenProp } from './types';

const COMPONENT_TYPES =
  /(?:import\(\s*['"]react['"]\s*\)\.|React\.)?\b(?:FC|FunctionComponent|VFC|ComponentType|ComponentClass|ForwardRefExoticComponent|NamedExoticComponent|ExoticComponent|MemoExoticComponent)\s*</gu;

/** The props types a component's declared type takes: `FC<P>` arguments and `(props: P) =>` parameters. */
function propsTypesIn(type: string): string[] {
  const out: string[] = [];
  [...type.matchAll(COMPONENT_TYPES)].forEach((m) => {
    const open = m.index + m[0].length - 1;
    const arg = splitMembers(type.slice(open + 1, matching(type, open)))[0]?.part.trim();
    if (arg !== undefined && arg !== '') out.push(arg);
  });
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over strings and comments
  for (let i = 0; i < type.length; i += 1) {
    const skipped = skipTrivia(type, i);
    if (skipped !== i) {
      i = skipped - 1;
      continue;
    }
    if (type[i] !== '(') continue;
    const close = matching(type, i);
    // `props: P` or a destructured `{ a, b }: P`
    let first = splitMembers(type.slice(i + 1, close))[0]?.part.trimStart() ?? '';
    if (first.startsWith('{')) first = `p${first.slice(matching(first, 0) + 1)}`;
    const param = /^[\w$]+\??\s*:(?<type>[\s\S]*)$/u.exec(first);
    // a function type (not a property's: `extend: (c) => …`) or a call signature `{ (props: P): R }`
    const before = type
      .slice(0, i)
      .replace(/<[^<>]*>\s*$/u, '')
      .trimEnd();
    const arrow = /^\s*=>/u.test(type.slice(close + 1)) && !before.endsWith(':');
    const call = /[{;,]$/u.test(before) && /^\s*:/u.test(type.slice(close + 1));
    if (param?.groups !== undefined && (arrow || call)) out.push(param.groups['type'] ?? '');
  }
  return out;
}

/** A props type and the files its names resolve in (where it is written, then where it was declared). */
type PropsType = { type: string; ctxs: FileCtx[] };
type Found = { ctx: FileCtx; at: number; types: PropsType[] };

const REFERENCE =
  /^(?:import\(\s*['"](?<spec>[^'"]+)['"]\s*\)\.)?(?<name>[\w$]+)\s*(?:<(?<args>[\s\S]*)>)?$/u;

/** `type Name<P> = …` → its parameters and body, here or where it comes from. */
function aliasDecl(
  name: string,
  ctx: FileCtx,
): { params: string; body: string; ctx: FileCtx } | undefined {
  return locate(name, ctx, (n, c) => {
    const m = new RegExp(
      String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?type\s+${escapeRe(n)}\b\s*(?:${TYPE_PARAMS})?\s*=`,
      'u',
    ).exec(c.src);
    if (m === null) return undefined;
    const start = m.index + m[0].length;
    return {
      params: m.groups?.['tp'] ?? '',
      body: c.src.slice(start, typeEnd(c.src, start)),
      ctx: c,
    };
  });
}

/** The props types in a component's declared type, following aliases (`MantineComponent<{ props: P }>`). */
function propsTypesOf(type: string, ctx: FileCtx, depth = 0): PropsType[] {
  const direct = propsTypesIn(type);
  if (direct.length > 0 || depth > 3) return direct.map((t) => ({ type: t, ctxs: [ctx] }));
  return splitTop(stripComments(type).trim(), '&').flatMap((part) => {
    const ref = REFERENCE.exec(part.trim())?.groups;
    if (ref === undefined) return [];
    const { spec } = ref;
    const from = spec === undefined ? ctx : readModule(ctx.path, spec);
    const alias = from === undefined ? undefined : aliasDecl(ref['name'] ?? '', from);
    if (alias === undefined) return [];
    const body = substitute(alias.body, alias.params, splitAtCommas(ref['args'] ?? ''));
    return propsTypesOf(body, alias.ctx, depth + 1).map((t) => ({
      type: t.type,
      ctxs: [ctx, ...t.ctxs],
    }));
  });
}

/** `declare function Name(props: P)` / `declare const Name: T` in `ctx`. */
function declaredComponent(name: string, ctx: FileCtx): Found | undefined {
  const id = escapeRe(name);
  if (name === 'default') {
    const ref = /\bexport\s+default\s+(?<id>[\w$]+)\s*;/u.exec(ctx.src)?.groups?.['id'];
    if (ref !== undefined) return declaredComponent(ref, ctx);
  }
  const fn = new RegExp(
    String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:default\s+)?(?:declare\s+)?function\s+${name === 'default' ? String.raw`[\w$]*` : id}\s*(?:<[^(]*>)?\s*\(`,
    'u',
  ).exec(ctx.src);
  if (fn !== null) {
    const open = fn.index + fn[0].length - 1;
    const at = fn.index + (fn[0].length - fn[0].trimStart().length);
    const params = `${ctx.src.slice(open, matching(ctx.src, open) + 1)} => 0`;
    return { ctx, at, types: propsTypesOf(params, ctx) };
  }
  const decl = new RegExp(
    String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?(?:const|let|var)\s+${id}\s*:`,
    'u',
  ).exec(ctx.src);
  if (decl === null) return undefined;
  const start = decl.index + decl[0].length;
  const at = decl.index + (decl[0].length - decl[0].trimStart().length);
  return { ctx, at, types: propsTypesOf(ctx.src.slice(start, typeEnd(ctx.src, start)), ctx) };
}

/**
 * `Name.member` (`Radio.Group`): the component its type names (`Group: typeof RadioGroup`, in the
 * declared type or a `declare namespace Name { var Group: … }`).
 */
function memberComponent(name: string, member: string, ctx: FileCtx): Found | undefined {
  const id = escapeRe(name);
  const m = escapeRe(member);
  const decl = new RegExp(
    String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?(?:const|let|var|function)\s+${id}\b`,
    'u',
  ).exec(ctx.src);
  if (decl === null) return undefined;
  const ns = new RegExp(String.raw`\bnamespace\s+${id}\s*\{`, 'u').exec(ctx.src);
  const scopes = [
    ctx.src.slice(decl.index, typeEnd(ctx.src, decl.index + decl[0].length)),
    ns === null ? '' : ctx.src.slice(ns.index, matching(ctx.src, ns.index + ns[0].length - 1)),
  ];
  // oxlint-disable-next-line no-restricted-syntax -- the narrowest scope that declares it wins
  for (const scope of scopes) {
    const ref = new RegExp(String.raw`\b${m}\s*:\s*typeof\s+(?<ref>[\w$]+)`, 'u').exec(scope);
    if (ref?.groups !== undefined) return locate(ref.groups['ref'] ?? '', ctx, declaredComponent);
    const typed = new RegExp(String.raw`\bvar\s+${m}\s*:`, 'u').exec(scope);
    if (typed !== null) {
      const start = typed.index + typed[0].length;
      const at = ctx.src.indexOf(scope) + typed.index;
      return { ctx, at, types: propsTypesOf(scope.slice(start, typeEnd(scope, start)), ctx) };
    }
  }
  return undefined;
}

/**
 * Docgen of the component `name` that the package import `spec` exports (`member`: of its static
 * `name.member`, as `<Radio.Group>`), or undefined.
 */
export function packageComponentDoc(
  spec: string,
  name: string,
  fromDir: string,
  member?: string,
): ComponentDoc | undefined {
  return packageEntryDoc(typesEntry(spec, fromDir), spec, name, member);
}

/** `packageComponentDoc` once the import's declaration file (`entry`) is known. */
export function packageEntryDoc(
  entry: string | undefined,
  spec: string,
  name: string,
  member?: string,
): ComponentDoc | undefined {
  const file = entry === undefined ? undefined : readFile(entry);
  const found =
    file === undefined
      ? undefined
      : locate(name, file, (n, c) =>
          member === undefined ? declaredComponent(n, c) : memberComponent(n, member, c),
        );
  if (found === undefined || found.types.length === 0) return undefined;
  const props = new Map<string, DocgenProp>();
  found.types.forEach(({ type, ctxs }) => {
    // names resolve where the type is written first, then in the alias that brought it in
    ctxs.toReversed().forEach((c) => {
      propsOfTypeMap(type, c.src, c.path).forEach((v, k) => {
        props.set(k, v);
      });
    });
  });
  // Storybook's tables leave out `ref`
  props.delete('ref');
  const own = name === 'default' ? (spec.split('/').at(-1) ?? name) : name;
  const displayName = member === undefined ? own : `${own}.${member}`;
  const doc = jsDoc(found.ctx.src, found.at);
  return {
    name: displayName,
    exported: name,
    info: { displayName, description: doc.description, props: Object.fromEntries(props) },
    jsDocTags: doc.tags,
  };
}
