/**
 * Storybook 11's snippet of a Lit story: its element as a template with the args written out, or
 * the story's own `render` with the args it reads replaced by their values.
 */
import { blankTemplates, closing } from '../../compile/docgen/blank';
import { escapeRe } from '../../compile/docgen/declarations';
import { attributeOf, elementApi, type CemDeclaration } from '../../shared/docgen/cem';
import { splitMembers } from '../../shared/docgen/source';
import {
  argTarget,
  litMarkup,
  type AttributeName,
  type MarkupArg,
  type Primitive,
} from '../../story/renderers/litMarkup';
import type { StorySnippet } from './snippets';
import { asFunction, customRender, storyArgs, stringText, type Arg } from './storySource';

const STYLES = new Set(['css', 'part', 'state']);

/** The value of an arg written as a plain literal. */
function plainValue(text: string): { of: Primitive } | undefined {
  const s = stringText(text);
  if (s !== undefined) return { of: s };
  if (/^-?\d+(?:\.\d+)?$/u.test(text)) return { of: Number(text) };
  const words: Record<string, Primitive> = {
    true: true,
    false: false,
    null: null,
    undefined,
  };
  return Object.hasOwn(words, text) ? { of: words[text] } : undefined;
}

/** Which attribute sets the arg `key`: named by the attribute itself or by its property. */
function attributeNames(d: CemDeclaration | undefined): AttributeName {
  if (d === undefined) return () => undefined;
  const api = elementApi(d);
  return (key) => {
    const field = api.fields.find((f) => f.name === key);
    const attribute = field === undefined ? undefined : attributeOf(field, api);
    return (attribute ?? api.attributes.find((a) => a.attribute.name === key))?.attribute.name;
  };
}

type Render = { params: string; body: string; block: boolean };

/** `(args) => html`…``, `render(args) { … }` or `function (args) { … }` → its parts. */
function renderParts(text: string): Render | undefined {
  const code = blankTemplates(text);
  const bare = /^(?:async\s+)?(?<p>[\w$]+)\s*=>/u.exec(code);
  const open = code.indexOf('(');
  const head = bare === null ? open : -1;
  if (
    bare === null &&
    !/^(?:async\s+)?(?:function\b\s*)?[\w$]*\s*\($/u.test(code.slice(0, open + 1))
  )
    return undefined;
  const end = head === -1 ? 0 : closing(code, head);
  const params = bare?.groups?.['p'] ?? text.slice(head + 1, end);
  const arrow = bare === null ? code.indexOf('=>', end) : bare[0].length - 2;
  const brace = code.indexOf('{', end);
  if (arrow !== -1 && (bare !== null || brace === -1 || arrow < brace)) {
    const body = text.slice(arrow + 2).trim();
    return { params, body, block: body.startsWith('{') };
  }
  return brace === -1 ? undefined : { params, body: text.slice(brace), block: true };
}

const objectText = (args: Arg[]): string =>
  args.length === 0
    ? '{}'
    : `{ ${args.map((a) => `${/^[A-Za-z_$][\w$]*$/u.test(a.key) ? a.key : `'${a.key}'`}: ${a.value}`).join(', ')} }`;

/** What the names of a render function's first parameter stand for. */
function bindings(param: string, args: Arg[]): Map<string, string> | undefined {
  const out = new Map<string, string>();
  const text = param.trim();
  const valueOf = (key: string): string => args.find((a) => a.key === key)?.value ?? 'undefined';
  if (!text.startsWith('{')) {
    const name = /^[\w$]+/u.exec(text)?.[0];
    if (name !== undefined) out.set(name, objectText(args));
    return out;
  }
  const taken = new Set<string>();
  // oxlint-disable-next-line no-restricted-syntax -- gives up at the first pattern it cannot read, and `...rest` is what the ones before it left
  for (const { part } of splitMembers(text.slice(1, closing(blankTemplates(text), 0)))) {
    const g =
      /^\s*(?:\.\.\.(?<rest>[\w$]+)|(?:(?<key>[\w$]+)|'(?<quoted>[^']+)')\s*(?::\s*(?<local>[\w$]+))?)\s*$/u.exec(
        part,
      )?.groups;
    if (g === undefined) {
      if (part.trim() === '') continue;
      // a default or a nested pattern
      return undefined;
    }
    if (g['rest'] !== undefined) {
      out.set(g['rest'], objectText(args.filter((a) => !taken.has(a.key))));
      continue;
    }
    const key = g['key'] ?? g['quoted'] ?? '';
    taken.add(key);
    out.set(g['local'] ?? key, valueOf(key));
  }
  return out;
}

/** What a value needs around it where it is called or has a member read. */
const wrapped = (value: string, after: string): string => {
  if (after.startsWith('(')) return `(${value})`;
  return /^\??\./u.test(after) && !/^(?:[\w$'"[]|undefined)/u.test(value) ? `(${value})` : value;
};

/** `label` in `{ label }`: the property needs its name back. */
function isShorthand(code: string, at: number, end: number): boolean {
  if (!/^\s*[,}]/u.test(code.slice(end)) || !/[{,]\s*$/u.test(code.slice(0, at))) return false;
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that walks back and stops at the bracket that holds it
  for (let i = at - 1; i >= 0; i -= 1) {
    const c = code[i] ?? '';
    if (')]}'.includes(c)) depth += 1;
    else if ('([{'.includes(c)) {
      if (depth === 0) return c === '{' && code[i - 1] !== '$';
      depth -= 1;
    }
  }
  return false;
}

/** `body` with the names bound to the story's args replaced by their values. */
function inlined(body: string, names: Map<string, string>, args: Arg[], whole: boolean): string {
  if (names.size === 0) return body;
  const code = blankTemplates(body);
  const any = [...names.keys()].map(escapeRe).join('|');
  let out = '';
  let last = 0;
  [...code.matchAll(new RegExp(String.raw`(?<![\w$.]|\.\s)(?:${any})(?![\w$])`, 'gu'))].forEach(
    (m) => {
      if (m.index < last) return;
      let end = m.index + m[0].length;
      let value = names.get(m[0]) ?? 'undefined';
      let replaced = value;
      // `{ label: x }`: a property's name, not the arg
      const property = /^\s*:/u.test(code.slice(end)) && /[{,]\s*$/u.test(code.slice(0, m.index));
      if (property) return;
      const member = whole
        ? /^\??(?:\.(?<name>[\w$]+)|\.?\[\s*(?<q>['"])(?<key>[^'"]+)\k<q>\s*\])/u.exec(
            body.slice(end),
          )
        : null;
      if (member !== null) {
        const key = member.groups?.['name'] ?? member.groups?.['key'];
        value = args.find((a) => a.key === key)?.value ?? 'undefined';
        end += member[0].length;
        replaced = value;
      }
      // `args.onClick?.(e)` → `(fn())(e)`
      if (code.startsWith('?.(', end)) end += 2;
      replaced = wrapped(value, code.slice(end));
      if (member === null && isShorthand(code, m.index, end)) replaced = `${m[0]}: ${value}`;
      out += body.slice(last, m.index) + replaced;
      last = end;
    },
  );
  return out + body.slice(last);
}

/** The story's render function; `Template` and `Template.bind({})` are looked up in the file. */
function renderText(code: string, exportName: string): string | undefined {
  const render = customRender(code, exportName);
  const name = /^(?<name>[\w$]+)(?:\.bind\([^)]*\))?$/u.exec(render?.trim() ?? '')?.groups?.[
    'name'
  ];
  if (name === undefined) return render;
  const from = new RegExp(
    String.raw`(?:^|\n)(?:export\s+)?const\s+${escapeRe(name)}\b[^=]*=\s*`,
    'u',
  ).exec(code);
  if (from === null) return render;
  const rest = code.slice(from.index + from[0].length);
  const next = /\n(?=[^\s})\]`])/u.exec(rest);
  return rest.slice(0, next?.index).trim().replace(/;$/u, '');
}

/** Storybook's snippet of a story whose component is the custom element `tag`. */
export function litSnippet(
  code: string,
  exportName: string,
  tag: string | undefined,
  declaration: CemDeclaration | undefined,
): StorySnippet {
  const { args, unresolved } = storyArgs(code, exportName);
  const missing = [...unresolved];
  const render = renderText(code, exportName);
  if (render !== undefined) {
    const parts = renderParts(render);
    const [first = ''] = parts === undefined ? [] : splitMembers(parts.params).map((p) => p.part);
    const names = bindings(first, args);
    if (parts !== undefined && names !== undefined) {
      const body = inlined(asFunction(parts.body), names, args, !first.trim().startsWith('{'));
      return { snippet: parts.block ? `const ${exportName} = () => ${body};` : body };
    }
    missing.push(render);
  }
  if (tag === undefined) return { warning: 'No static snippet: the story has no component.' };
  const list = args.flatMap((a): MarkupArg[] => {
    const value = plainValue(a.value);
    // a style can only be written out from a literal
    if (value === undefined && STYLES.has(argTarget(a.key).kind)) {
      missing.push(a.value);
      return [];
    }
    return [{ key: a.key, text: a.value, value }];
  });
  return {
    snippet: litMarkup(tag, list, attributeNames(declaration)),
    warning:
      missing.length === 0
        ? undefined
        : `Incomplete snippet: ${missing.map((u) => `\`${u}\``).join(', ')} could not be resolved statically.`,
  };
}
