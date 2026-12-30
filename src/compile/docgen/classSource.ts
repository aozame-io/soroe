/** Finds classes in source text and splits their bodies into members, without a parser. */
import { blank, closing, type Blanked } from './blank';
import { escapeRe, type FileCtx } from './declarations';

type Decorator = { name: string; args: string };

/** A member of a class body as written. */
export type Raw = {
  at: number;
  name: string;
  decorators: Decorator[];
  modifiers: Set<string>;
  optional: boolean;
  /** Methods and accessors: the text between the parentheses. */
  params?: string | undefined;
  type?: string | undefined;
  value?: string | undefined;
  body?: string | undefined;
};

/** A file with its blanked text (kept while the file is being read for several classes). */
const blanked = new Map<string, { src: string; text: Blanked }>();
export function blankedOf(ctx: FileCtx): Blanked {
  const known = blanked.get(ctx.path);
  if (known?.src === ctx.src) return known.text;
  const text = blank(ctx.src);
  if (blanked.size >= 64) blanked.clear();
  blanked.set(ctx.path, { src: ctx.src, text });
  return text;
}

/** Index of the `>` closing the `<` at `open` in blanked code (`=>` is not one). */
function closingAngle(code: string, open: number, end: number): number {
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets
  for (let i = open; i < end; i += 1) {
    const c = code[i];
    if (c === '(' || c === '{' || c === '[') i = closing(code, i);
    else if (c === '<') depth += 1;
    else if (c === '>' && code[i - 1] !== '=') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return end;
}

/** Where a type (`stop` is `=`) or an initializer starting at `from` ends. */
export function valueEnd(code: string, from: number, end: number, type: boolean): number {
  let i = from;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets and type arguments
  while (i < end) {
    const c = code[i] ?? '';
    if (c === '(' || c === '[' || c === '{') {
      // a method's body after its return type
      if (
        type &&
        c === '{' &&
        code.slice(from, i).trim() !== '' &&
        !/[|&:,<=]\s*$|=>\s*$/u.test(code.slice(from, i))
      )
        return i;
      i = closing(code, i) + 1;
      continue;
    }
    if (type && c === '<') {
      i = closingAngle(code, i, end) + 1;
      continue;
    }
    if (c === ';' || (type && c === '=' && code[i + 1] !== '>')) return i;
    if (c === '\n' && code.slice(from, i).trim() !== '') {
      const before = code.slice(from, i).trimEnd();
      const goesOn =
        /(?:[=|&?:+\-*/,(<.!]|=>)$/u.test(before) ||
        /^\s*(?:[|&?:.+*/)\],]|-|=>|as\b|satisfies\b)/u.test(code.slice(i, i + 200));
      if (!goesOn) return i;
    }
    i += 1;
  }
  return end;
}

const MODIFIER =
  /^(?:public|private|protected|static|override|readonly|declare|abstract|async|accessor|get|set)\b(?!\s*[=(:;?!<])/u;
const NAME = /^(?:(?<name>#?[\w$]+)|"(?<quoted>[^"]*)"|\[)/u;

function afterSpace(code: string, from: number, to: number): number {
  let i = from;
  // oxlint-disable-next-line no-restricted-syntax -- moves on to the next sign that is not a space
  while (i < to && /\s/u.test(code[i] ?? '')) i += 1;
  return i;
}

/** The members of the class body between `from` and `to`. */
export function classMembers(src: string, code: string, from: number, to: number): Raw[] {
  const out: Raw[] = [];
  let i = from;
  // oxlint-disable-next-line no-restricted-syntax -- a parser: where a member ends is known only once it is read
  while (i < to) {
    if (/[\s;,]/u.test(code[i] ?? '')) {
      i += 1;
      continue;
    }
    const at = i;
    const decorators: Decorator[] = [];
    const modifiers = new Set<string>();
    // oxlint-disable-next-line no-restricted-syntax -- a parser: reads decorators as long as there are any
    while (code[i] === '@') {
      const name = /^@[\w$.]+/u.exec(code.slice(i, i + 100))?.[0] ?? '@';
      i += name.length;
      if (code[i] === '(') {
        const end = closing(code, i);
        decorators.push({ name: name.slice(1), args: src.slice(i + 1, end) });
        i = end + 1;
      } else decorators.push({ name: name.slice(1), args: '' });
      i = afterSpace(code, i, to);
    }
    // oxlint-disable-next-line no-restricted-syntax -- a parser: reads modifiers as long as there are any
    for (;;) {
      const m = MODIFIER.exec(code.slice(i, i + 200));
      if (m === null) break;
      modifiers.add(m[0]);
      i += m[0].length;
      i = afterSpace(code, i, to);
    }
    if (code[i] === '*') {
      i += 1;
      i = afterSpace(code, i, to);
    }
    if (code[i] === '{') {
      // `static { … }`
      i = closing(code, i) + 1;
      continue;
    }
    const m = NAME.exec(code.slice(i, i + 200));
    if (m === null) {
      i += 1;
      continue;
    }
    let name = m.groups?.['name'] ?? src.slice(i + 1, i + m[0].length - 1);
    if (m[0] === '[') {
      name = '';
      i = closing(code, i) + 1;
    } else i += m[0].length;
    i = afterSpace(code, i, to);
    const raw: Raw = { at, name, decorators, modifiers, optional: false };
    if (code[i] === '?' || code[i] === '!') {
      raw.optional = code[i] === '?';
      i += 1;
      i = afterSpace(code, i, to);
    }
    if (code[i] === '<') {
      i = closingAngle(code, i, to) + 1;
      i = afterSpace(code, i, to);
    }
    if (code[i] === '(') {
      const end = closing(code, i);
      raw.params = src.slice(i + 1, end);
      i = end + 1;
      i = afterSpace(code, i, to);
    }
    if (code[i] === ':') {
      const end = valueEnd(code, i + 1, to, true);
      raw.type = src.slice(i + 1, end).trim();
      i = end;
      i = afterSpace(code, i, to);
    }
    if (raw.params !== undefined) {
      if (code[i] === '{') {
        const end = closing(code, i);
        raw.body = src.slice(i, end + 1);
        i = end + 1;
      }
    } else if (code[i] === '=') {
      const end = valueEnd(code, i + 1, to, false);
      raw.value = src.slice(i + 1, end).trim();
      i = end;
    }
    if (name !== '') out.push(raw);
  }
  return out;
}

export type ClassText = {
  ctx: FileCtx;
  name: string;
  /** Start of the statement (its doc comment ends before it). */
  at: number;
  heritage: string;
  from: number;
  to: number;
};

/** Start of the class statement whose `class` keyword is at `index`: before `export` and decorators. */
function statementStart(code: string, index: number): number {
  let at = index;
  // oxlint-disable-next-line no-restricted-syntax -- steps back over each modifier and decorator, as long as there are any
  for (;;) {
    const before = code.slice(0, at).trimEnd();
    const word = /\b(?:export|default|declare|abstract)$/u.exec(before);
    if (word !== null) {
      at = word.index;
      continue;
    }
    // `@customElement("x")`
    if (!before.endsWith(')')) {
      const bare = /@[\w$.]+$/u.exec(before);
      if (bare === null) return at;
      at = bare.index;
      continue;
    }
    const start = before.lastIndexOf('@');
    const open = start === -1 ? -1 : before.indexOf('(', start);
    if (open === -1 || closing(code, open) !== before.length - 1) return at;
    at = start;
  }
}

/** The class whose `class` keyword is at `index`. */
function classText(ctx: FileCtx, index: number, name: string): ClassText | undefined {
  const { code } = blankedOf(ctx);
  let i = index + 5;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets and type arguments
  while (i < code.length && code[i] !== '{') {
    if (code[i] === '<') i = closingAngle(code, i, code.length);
    else if (code[i] === '(') i = closing(code, i);
    i += 1;
  }
  if (i >= code.length) return undefined;
  const heritage = /\bextends\b(?<h>[\s\S]*?)(?:\bimplements\b[\s\S]*)?$/u.exec(
    code.slice(index, i),
  );
  return {
    ctx,
    name,
    at: statementStart(code, index),
    heritage: heritage?.groups?.['h'] ?? '',
    from: i + 1,
    to: closing(code, i),
  };
}

/** The class `name` of a file, or the class a mixin function `name` returns. */
export function findClass(name: string, ctx: FileCtx): ClassText | undefined {
  const { code } = blankedOf(ctx);
  const id = name === 'default' ? undefined : escapeRe(name);
  const declared = new RegExp(
    id === undefined
      ? String.raw`\bexport\s+default\s+(?:abstract\s+)?(?<kw>class)\b\s*(?<name>[\w$]+)?`
      : String.raw`(?<![\w$.])(?<kw>class)\s+(?<name>${id})(?![\w$])`,
    'u',
  ).exec(code);
  if (declared !== null)
    return classText(
      ctx,
      declared.index + declared[0].indexOf('class'),
      declared.groups?.['name'] ?? '',
    );
  if (id === undefined) {
    const ref = /\bexport\s+default\s+(?<ref>[\w$]+)\s*(?:;|\n|$)/u.exec(code)?.groups?.['ref'];
    return ref === undefined || ref === 'default' ? undefined : findClass(ref, ctx);
  }
  // `const Name = class extends …`, or a mixin: `const Name = (Base) => { class X extends Base … }`
  const holder = new RegExp(
    String.raw`(?<![\w$.])(?:const|let|var|function)\s+${id}(?![\w$])`,
    'u',
  ).exec(code);
  if (holder === null) return undefined;
  const next = /(?:^|[\n;])(?:export\s|const\s|function\s|class\s)/u.exec(
    code.slice(holder.index + holder[0].length),
  );
  const end = next === null ? code.length : holder.index + holder[0].length + next.index;
  const inner = /\bclass\b/u.exec(code.slice(holder.index, end));
  return inner === null ? undefined : classText(ctx, holder.index + inner.index, name);
}

/** The names in `extends Sized(Base)`: mixins and the superclass. */
export const parentNames = (heritage: string): string[] => [
  ...new Set(
    [...heritage.replaceAll(/<[^()]*>/gu, '').matchAll(/(?<![\w$.])(?<n>[A-Z][\w$]*)/gu)].map(
      (m) => m.groups?.['n'] ?? '',
    ),
  ),
];
