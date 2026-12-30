/**
 * Docgen for JSX components (React, Preact, hono/jsx), from the source text alone: finds the
 * components a file declares (`function`, arrow functions, `FC<P>`, `memo`, `forwardRef`), the type
 * of their props (docgen/types.ts) and the defaults from destructuring. Storybook's React docs read
 * the same shape (`__docgenInfo`).
 */
import { matching, splitMembers, squash, stripComments } from '../../shared/docgen/source';
import { locate, readFile } from './declarations';
import { enumDefault } from './enums';
import { jsDoc } from './jsDoc';
import { propsOfTypeMap, splitAtCommas, type DocgenInfo, type DocgenProp } from './types';

/** `exported`: the name the module exports it under (`default` for a default export). */
/** `jsDocTags`: the tags of the component's JSDoc (`@summary`, `@deprecated`…), for the manifest. */
export type ComponentDoc = {
  name: string;
  exported: string;
  info: DocgenInfo;
  jsDocTags?: Record<string, string[]> | undefined;
  /** The file that declares it, when it was found through an index file. */
  file?: string | undefined;
};

/**
 * An index file declares no components: the docs of those of `names` that the file at `path`
 * re-exports and `declared` lacks, each with the file that declares it.
 */
export function reexportedDocs(
  names: readonly string[],
  path: string,
  declared: readonly { exported: string }[],
): ComponentDoc[] {
  const missing = names.filter((name) => !declared.some((d) => d.exported === name));
  const index = missing.length === 0 ? undefined : readFile(path);
  if (index === undefined) return [];
  return missing.flatMap((name) => {
    const doc = locate(name, index, (local, ctx) => {
      const own = componentDocs(ctx.src, ctx.path).find(
        (d) => d.exported === local || d.name === local,
      );
      return own === undefined ? undefined : { ...own, file: ctx.path };
    });
    return doc === undefined ? [] : [{ ...doc, exported: name }];
  });
}

/** `{ a, b = 'x', c: alias = 1, ...rest }` → defaults by prop name. */
export function destructuredDefaults(pattern: string): Map<string, string> {
  const out = new Map<string, string>();
  splitMembers(pattern).forEach(({ part }) => {
    const m = /^\s*(?<name>[\w$]+)\s*(?::\s*[\w$]+\s*)?=(?<value>[\s\S]+)$/u.exec(
      stripComments(part),
    );
    if (m?.groups !== undefined) out.set(m.groups['name'] ?? '', squash(m.groups['value'] ?? ''));
  });
  return out;
}

/** The first parameter of the function whose `(` is at `open`: its destructuring and its type. */
function firstParam(src: string, open: number): { pattern?: string; type?: string } {
  const close = matching(src, open);
  const param = splitMembers(src.slice(open + 1, close))[0]?.part.trim() ?? '';
  if (param.startsWith('{')) {
    const end = matching(param, 0);
    const rest = param.slice(end + 1).trim();
    return {
      pattern: param.slice(1, end),
      ...(rest.startsWith(':') ? { type: rest.slice(1) } : {}),
    };
  }
  const typed = /^[\w$]+\s*\??\s*:(?<type>[\s\S]+)$/u.exec(param);
  return typed?.groups === undefined ? {} : { type: typed.groups['type'] ?? '' };
}

/** `FC<P>`, `forwardRef<R, P>`, `memo<P>`: the props type in an annotation or a call's type args. */
function propsTypeArg(text: string): string | undefined {
  const m =
    /(?:React\.)?(?<fn>FC|FunctionComponent|VFC|ComponentType|forwardRef|memo)\s*<(?<args>[\s\S]*)>/u.exec(
      text,
    );
  if (m?.groups === undefined) return undefined;
  const args = splitAtCommas(m.groups['args'] ?? '');
  return m.groups['fn'] === 'forwardRef' ? args[1] : args[0];
}

const FUNCTION =
  /(?:^|\n)[ \t]*(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s*\*?\s*(?<name>[A-Z][\w$]*)\s*(?<tp><[^(]*>)?\s*\(/gu;
const CONST =
  /(?:^|\n)[ \t]*(?:export\s+)?(?:const|let)\s+(?<name>[A-Z][\w$]*)\s*(?::(?<ann>[^=]+))?=\s*/gu;

/** Every component the file declares at the top level, with its docgen. */
export function componentDocs(src: string, path: string): ComponentDoc[] {
  const found: ComponentDoc[] = [];
  const hasDefault = /\bexport\s+default\b/u.test(src);
  const add = (name: string, at: number, open: number, annotation?: string): void => {
    const { pattern, type } = open === -1 ? {} : firstParam(src, open);
    const propsType = type ?? annotation;
    const props =
      propsType === undefined
        ? new Map<string, DocgenProp>()
        : propsOfTypeMap(propsType, src, path);
    const defaults =
      pattern === undefined ? new Map<string, string>() : destructuredDefaults(pattern);
    defaults.forEach((value, k) => {
      const prop = props.get(k);
      if (prop !== undefined)
        props.set(k, { ...prop, defaultValue: { value: enumDefault(prop.type, value) } });
    });
    const isDefault =
      /^\s*export\s+default\b/u.test(src.slice(at, at + 40)) ||
      (hasDefault &&
        new RegExp(
          String.raw`\bexport\s+default\s+${name.replaceAll('$', String.raw`\$`)}\s*;?\s*(?:\n|$)`,
          'u',
        ).test(src));
    const doc = jsDoc(src, at);
    found.push({
      name,
      exported: isDefault ? 'default' : name,
      info: {
        displayName: name,
        description: doc.description,
        props: Object.fromEntries(props),
      },
      jsDocTags: doc.tags,
    });
  };
  [...src.matchAll(FUNCTION)].forEach((m) => {
    const at = m.index + (m[0].length - m[0].trimStart().length);
    add(m.groups?.['name'] ?? '', at, m.index + m[0].length - 1);
  });
  [...src.matchAll(CONST)].forEach((m) => {
    const at = m.index + (m[0].length - m[0].trimStart().length);
    const rest = src.slice(m.index + m[0].length);
    const wrapper = /^(?:React\.)?(?:memo|forwardRef)\s*(?<targs><[^(]*>)?\s*\(\s*/u.exec(rest);
    const body = wrapper === null ? rest : rest.slice(wrapper[0].length);
    const fn = /^(?:async\s+)?(?:function\s*[\w$]*\s*(?:<[^(]*>)?\s*\(|\()/u.exec(body);
    const annotation = propsTypeArg(m.groups?.['ann'] ?? '') ?? propsTypeArg(wrapper?.[0] ?? '');
    if (fn === null && annotation === undefined) return;
    const open =
      fn === null ? -1 : m.index + m[0].length + (wrapper?.[0].length ?? 0) + fn[0].length - 1;
    // `const Theme = (a, b) => …` that isn't an arrow (a call) is not a component
    if (
      fn !== null &&
      fn[0] === '(' &&
      !/^\s*(?::[^=]*)?=>/u.test(src.slice(matching(src, open) + 1))
    )
      return;
    add(m.groups?.['name'] ?? '', at, open, annotation);
  });
  return found;
}
