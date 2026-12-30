/** The parts of a `.svelte` file docgen reads, and what a prop's type and default say. */
import { describeType, matching, stripComments } from '../../shared/docgen/source';
import { aliasText, withConstValues } from './constValues';
import { escapeRe, readFile, type FileCtx } from './declarations';
import { jsDoc, jsDocText } from './jsDoc';
import { propsWithTags, type DocgenProp, type DocgenType } from './types';

export type Tags = Record<string, string[]>;

export type SvelteProp = {
  name: string;
  optional: boolean;
  description: string;
  tags: Tags;
  /** Undefined: nothing says what it is. */
  type?: DocgenType | undefined;
  defaultValue?: string | undefined;
};

/** An event (its type) or a slot (the props it passes to its content). */
export type SvelteMember = { name: string; description: string; type: string };

export type SvelteDocgen = {
  name: string;
  description: string;
  tags: Tags;
  /** The `generics` attribute of the script. */
  generics?: string | undefined;
  props: SvelteProp[];
  events: SvelteMember[];
  slots: SvelteMember[];
};

/** Storybook's text for a default it can't print (`id = slugify()`). */
export const UNPRINTABLE = '...';

const SCRIPT = /<script\b(?<attrs>(?:"[^"]*"|'[^']*'|[^>"'])*)>(?<body>[\s\S]*?)<\/script\s*>/gu;
const STYLE = /<style\b[^>]*>[\s\S]*?<\/style\s*>/gu;
const COMMENT = /<!--(?<text>[\s\S]*?)-->/gu;

export type Source = {
  script: string;
  instance: string;
  generics?: string | undefined;
  markup: string;
};

export function readSource(src: string): Source {
  const module: string[] = [];
  const instance: string[] = [];
  let generics: string | undefined;
  // a `<script>` in a comment (an example) is not the component's
  const code = src.replaceAll(COMMENT, '');
  [...code.matchAll(SCRIPT)].forEach((m) => {
    const attrs = m.groups?.['attrs'] ?? '';
    const isModule = /\smodule\b|\bcontext\s*=\s*["']module["']/u.test(attrs);
    (isModule ? module : instance).push(m.groups?.['body'] ?? '');
    generics ??= /\bgenerics\s*=\s*(?<q>["'])(?<g>[\s\S]*?)\k<q>/u.exec(attrs)?.groups?.['g'];
  });
  return {
    script: [...module, ...instance].join('\n'),
    instance: instance.join('\n'),
    generics,
    markup: code.replaceAll(SCRIPT, '').replaceAll(STYLE, ''),
  };
}

/** The `<!-- @component … -->` comment: the component's description and tags. */
export function componentComment(src: string): { description: string; tags: Tags } {
  const markup = src.replaceAll(SCRIPT, '');
  const comments = [...markup.matchAll(COMMENT)]
    .map((m) => m.groups?.['text'] ?? '')
    .filter((text) => /@component\b/u.test(text));
  const text = comments.find((c) => /^\s*@component\b/u.test(c)) ?? comments[0];
  return jsDocText((text ?? '').replace(/@component\b/u, '').trim());
}

/** `const NAME = 'x'` in the script → its initializer. */
function constant(name: string, script: string): string | undefined {
  const m = new RegExp(
    String.raw`(?:^|[\n;])\s*(?:export\s+)?const\s+${escapeRe(name)}\s*(?::[^=\n]+)?=\s*(?<v>[^\n;]+)`,
    'u',
  ).exec(script);
  return m?.groups?.['v']?.trim();
}

/** A default as Storybook's Svelte docgen prints it. */
export function defaultText(raw: string, script: string, depth = 0): string | undefined {
  const text = stripComments(raw)
    .trim()
    .replace(/\s+(?:as|satisfies)\s+[^)\]}]+$/u, '');
  if (text === 'undefined') return undefined;
  if (/^(?:\d[\w.]*|\.\d+|true|false|null)$/u.test(text)) return text;
  const s = /^(?<q>['"])(?<s>(?:\\.|(?!\k<q>)[^\\])*)\k<q>$/u.exec(text)?.groups;
  if (s !== undefined)
    return s['q'] === '"'
      ? text
      : `"${(s['s'] ?? '').replaceAll(String.raw`\'`, "'").replaceAll(/(?<!\\)"/gu, String.raw`\"`)}"`;
  if (/^(?:\[|\{|new\s)/u.test(text)) return raw.trim();
  if (/^(?:async\s+)?(?:\([\s\S]*\)|[\w$]+)\s*(?::[^=]+)?=>/u.test(text)) return 'function';
  if (/^[\w$]+$/u.test(text)) {
    if (new RegExp(String.raw`\bfunction\s+${escapeRe(text)}\b`, 'u').test(script))
      return 'function';
    const value = depth > 3 ? undefined : constant(text, script);
    const known = value === undefined ? undefined : defaultText(value, script, depth + 1);
    if (known !== undefined && /^(?:"|\d|true$|false$|null$|function$)/u.test(known)) return known;
  }
  return UNPRINTABLE;
}

/** The type of a prop that only its default describes. */
export function inferred(value: string | undefined): DocgenType | undefined {
  if (value === undefined) return { name: 'any' };
  const text = value.trim();
  if (/^['"`]/u.test(text)) return { name: 'string' };
  if (/^-?\d/u.test(text)) return { name: 'number' };
  if (text === 'true' || text === 'false') return { name: 'boolean' };
  if (/^(?:async\s+)?(?:\([^)]*\)|[\w$]+)\s*=>/u.test(text)) return { name: 'Function' };
  if (text.startsWith('[')) return { name: 'any[]', raw: 'any[]' };
  if (text.startsWith('{')) return { name: 'object', raw: 'object' };
  return { name: 'any' };
}

/** `{…}` at the start of a JSDoc tag → its type and the rest. */
export function braced(text: string): { type: string; rest: string } | undefined {
  if (!text.startsWith('{')) return undefined;
  const end = matching(text, 0);
  return { type: text.slice(1, end).trim(), rest: text.slice(end + 1).trim() };
}

/** The props of a JSDoc `@typedef {Object} Name` with `@property` tags in the script. */
export function typedef(name: string, script: string): Map<string, DocgenProp> | undefined {
  // oxlint-disable-next-line no-restricted-syntax -- stops at the typedef with this name, and does not read the comments behind it
  for (const m of script.matchAll(/\/\*\*[\s\S]*?\*\//gu)) {
    const { tags } = jsDoc(script, m.index + m[0].length);
    const def = braced(tags['typedef']?.[0] ?? '');
    if (def === undefined || def.rest.split(/\s/u)[0] !== name) continue;
    const out = new Map<string, DocgenProp>();
    [...(tags['property'] ?? []), ...(tags['prop'] ?? [])].forEach((text) => {
      const prop = braced(text);
      const g =
        /^(?:\[\s*(?<opt>[\w$-]+)\s*(?:=(?<d>[^\]]*))?\]|(?<req>[\w$-]+))\s*(?:-\s*)?(?<desc>[\s\S]*)$/u.exec(
          prop?.rest ?? '',
        )?.groups;
      const key = g?.['opt'] ?? g?.['req'];
      if (prop === undefined || key === undefined) return;
      out.set(key, {
        required: g?.['opt'] === undefined,
        description: g?.['desc']?.trim() ?? '',
        type: describeType(prop.type),
        ...(g?.['d'] === undefined ? {} : { defaultValue: { value: g['d'].trim() } }),
      });
    });
    if (out.size > 0) return out;
    return def.type === '' ? undefined : propsWithTags(def.type, script, '');
  }
  return undefined;
}

/** `Tone | null` with the project's aliases looked up: `'info' | 'warning' | null`. */
export function resolved(type: DocgenType, ctx: FileCtx, depth = 0): DocgenType {
  if (depth > 5) return type;
  if (type.name === 'union') {
    const parts = (type.value ?? []).flatMap((p) => {
      if (!('name' in p)) return [];
      const r = resolved(p, ctx, depth + 1);
      return r.name === 'union' ? (r.value ?? []).filter((v) => 'name' in v) : [r];
    });
    return { ...type, value: parts };
  }
  if (type.raw !== type.name) return type;
  const values = withConstValues(type.name, ctx);
  if (values !== type.name) return describeType(values);
  if (!/^[A-Z][\w$]*$/u.test(type.name)) return type;
  const text = aliasText(type.name, ctx);
  if (text === undefined) return type;
  const found = resolved(describeType(text), ctx, depth + 1);
  // an object or array type keeps the name it was given, as TypeScript prints it
  return found.name === 'object' ? type : found;
}

export function fromType(
  props: Map<string, DocgenProp>,
  script: string,
  path: string,
): Map<string, SvelteProp> {
  const files = new Map<string, string>([[path, script]]);
  return new Map(
    [...props].map(([name, p]) => {
      const file = p.source ?? path;
      const src = files.get(file) ?? readFile(file)?.src ?? '';
      files.set(file, src);
      return [
        name,
        {
          name,
          optional: !p.required,
          description: p.description,
          tags: p.tags ?? {},
          type: resolved(p.type, { path: file, src, depth: 0 }),
          defaultValue: p.defaultValue?.value,
        },
      ];
    }),
  );
}
