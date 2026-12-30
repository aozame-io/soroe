/**
 * Types made from a constant (`(typeof SIZES)[number]`, `keyof typeof TONES`,
 * `(typeof TONES)[keyof typeof TONES]`): read as the union of literals TypeScript makes of them, so
 * that the prop gets its choices. The constant may be in another file.
 */
import { matching, splitMembers, splitTop, stripComments } from '../../shared/docgen/source';
import { deeper, escapeRe, locate, typeEnd, type FileCtx } from './declarations';

/** What a constant written as `[…]` or `{…}` holds: the text inside, whether it is `as const`, its file. */
type Written = { body: string; fixed: boolean; ctx: FileCtx };

const LITERAL = /^(?:'[^'\\]*'|"[^"\\]*"|-?\d[\d_.]*|true|false|null)$/u;

/** `const name = […]` / `= {…}`, or `const name: readonly […]` as declaration files write a list. */
function constant(name: string, open: '[' | '{', from: FileCtx): Written | undefined {
  return locate(name, from, (n, ctx) => {
    const before = open === '[' ? String.raw`(?:=|:\s*readonly\b)\s*\[` : String.raw`=\s*\{`;
    const found = new RegExp(
      String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?const\s+${escapeRe(n)}\s*${before}`,
      'u',
    ).exec(ctx.src);
    if (found === null) return undefined;
    const start = found.index + found[0].length - 1;
    const end = matching(ctx.src, start);
    const declared = /:\s*readonly\s*\[$/u.test(found[0]);
    const fixed = declared || /^\s*as\s+const\b/u.test(ctx.src.slice(end + 1));
    return { body: ctx.src.slice(start + 1, end), fixed, ctx };
  });
}

/** The entries between the commas of a list or an object, without their comments. */
const entries = (body: string): string[] =>
  splitMembers(stripComments(body).replaceAll('\n', ' ')).map(({ part }) => part.trim());

/** Every entry's literals in one list, or undefined when one of them can't be read (no half list of choices). */
function allOf(
  written: Written,
  read: (entry: string) => string | undefined,
  spread: (name: string, ctx: FileCtx) => string[] | undefined,
): string[] | undefined {
  const found = entries(written.body).map((entry) => {
    const other = /^\.\.\.\s*(?<name>[\w$]+)$/u.exec(entry)?.groups?.['name'];
    if (other !== undefined) return spread(other, deeper(written.ctx, written.ctx));
    const value = read(entry);
    return value === undefined ? undefined : [value];
  });
  return found.includes(undefined) ? undefined : found.flatMap((values) => values ?? []);
}

const literalOf = (text: string | undefined): string | undefined =>
  text !== undefined && LITERAL.test(text) ? text : undefined;

/** `['a', 'b'] as const` → its values. Without `as const` they are only `string`. */
function listValues(name: string, from: FileCtx): string[] | undefined {
  const list = constant(name, '[', from);
  return list?.fixed === true ? allOf(list, literalOf, listValues) : undefined;
}

/** `key: value`, `'key': value`, `key` or `key() {}` of an object. */
const ENTRY =
  /^(?:async\s+)?(?:(?<name>[A-Za-z_$][\w$]*)|(?<quoted>'[^'\\]*'|"[^"\\]*")|(?<number>\d+))\s*(?:$|\(|:\s*(?<value>[\s\S]+)$)/u;

function keyOf(entry: string): string | undefined {
  const key = ENTRY.exec(entry)?.groups;
  return key?.['name'] === undefined ? (key?.['quoted'] ?? key?.['number']) : `'${key['name']}'`;
}

function objectKeys(name: string, from: FileCtx): string[] | undefined {
  const object = constant(name, '{', from);
  if (object === undefined) return undefined;
  return allOf(object, keyOf, objectKeys);
}

function objectValues(name: string, from: FileCtx): string[] | undefined {
  const object = constant(name, '{', from);
  if (object?.fixed !== true) return undefined;
  // in an object with a spread, a later key can replace a value: not followed
  return allOf(
    object,
    (entry) => literalOf(ENTRY.exec(entry)?.groups?.['value']),
    () => undefined,
  );
}

const TYPEOF = String.raw`(?:\(\s*typeof\s+(?<a>[\w$]+)\s*\)|typeof\s+(?<b>[\w$]+))`;
const ITEM = new RegExp(String.raw`^${TYPEOF}\s*\[\s*number\s*\]$`, 'u');
const KEY = new RegExp(String.raw`^keyof\s+${TYPEOF}$`, 'u');
const VALUE = new RegExp(
  String.raw`^${TYPEOF}\s*\[\s*keyof\s+(?:\(\s*typeof\s+(?<c>[\w$]+)\s*\)|typeof\s+(?<d>[\w$]+))\s*\]$`,
  'u',
);

/** The literals one part of a union stands for, or undefined when it is not made from a constant. */
function valuesOf(part: string, ctx: FileCtx): string[] | undefined {
  const text = stripComments(part).trim();
  const named = (re: RegExp): string | undefined => {
    const g = re.exec(text)?.groups;
    const name = g?.['a'] ?? g?.['b'];
    // `(typeof A)[keyof typeof B]` is not all the values of A
    const key = g?.['c'] ?? g?.['d'] ?? name;
    return key === name ? name : undefined;
  };
  const item = named(ITEM);
  if (item !== undefined) return listValues(item, ctx);
  const keys = named(KEY);
  if (keys !== undefined) return objectKeys(keys, ctx);
  const value = named(VALUE);
  return value === undefined ? undefined : objectValues(value, ctx);
}

/** `type` (written in `ctx`) with the parts made from a constant replaced by their literals; the rest as it is. */
export function withConstValues(type: string, ctx: FileCtx): string {
  if (!/\btypeof\b/u.test(type)) return type;
  const parts = splitTop(type, '|');
  const read = parts.map((part) => valuesOf(part, ctx));
  if (read.every((values) => values === undefined || values.length === 0)) return type;
  const all = parts.flatMap((part, i) => {
    const values = read[i] ?? [];
    return values.length === 0 ? [part] : values;
  });
  return [...new Set(all)].join(' | ');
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
    // a constant is looked up from the file that names it here
    return withConstValues(c.src.slice(start, typeEnd(c.src, start)), c);
  });
}
