/**
 * A small reader for TypeScript / JSX source text: just enough to find components, their props
 * types and the members of those types. It skips strings, template literals and comments, and
 * matches brackets; it is not a full parser (docgen only needs declarations at the top level).
 */

import type { DocgenType } from '../../compile/docgen/types';

/** Index just past the string, template literal or comment starting at `i`, or `i` if none. */
export function skipTrivia(src: string, i: number): number {
  const c = src[i];
  const next = src[i + 1];
  if (c === '/' && next === '/') {
    const end = src.indexOf('\n', i);
    return end === -1 ? src.length : end;
  }
  if (c === '/' && next === '*') {
    const end = src.indexOf('*/', i + 2);
    return end === -1 ? src.length : end + 2;
  }
  if (c === '"' || c === "'" || c === '`') {
    let j = i + 1;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over escapes and `${…}`
    while (j < src.length && src[j] !== c) {
      if (src[j] === '\\') j += 1;
      else if (c === '`' && src[j] === '$' && src[j + 1] === '{') j = matching(src, j + 1);
      j += 1;
    }
    return j + 1;
  }
  return i;
}

/**
 * Index of the bracket closing the one at `open`. `<` only counts as a bracket when the caller
 * says it opens type arguments; inside, `=>` is an arrow and not a closing `>`.
 */
export function matching(src: string, open: number): number {
  // closing brackets still expected, innermost last
  const stack: string[] = [];
  let top = '';
  let i = open;
  // oxlint-disable-next-line no-restricted-syntax -- speed: a scanner that stops at the bracket that closes, called for nearly every bracket
  while (i < src.length) {
    const c = src[i] ?? '';
    if (c === '/' || c === '"' || c === "'" || c === '`') {
      const skipped = skipTrivia(src, i);
      if (skipped !== i) {
        i = skipped;
        continue;
      }
    }
    const close =
      c === '('
        ? ')'
        : c === '['
          ? ']'
          : c === '{'
            ? '}'
            : c === '<' && (i === open || top === '>')
              ? '>'
              : '';
    if (close !== '') {
      stack.push(close);
      top = close;
    } else if (c === '>' && src[i - 1] === '=') {
      // an arrow, not a closing angle bracket
    } else if (c === top) {
      stack.pop();
      if (stack.length === 0) return i;
      top = stack.at(-1) ?? '';
    }
    i += 1;
  }
  return src.length - 1;
}

/** Where the text before `end` ends, without the spaces there. */
export function endOfText(text: string, end: number, from = 0): number {
  let k = end;
  // oxlint-disable-next-line no-restricted-syntax -- speed: steps back over spaces without copying the text in front of them
  while (k > from && /\s/u.test(text[k - 1] ?? '')) k -= 1;
  return k;
}

/** Whether `text[i]` (a `<`) follows a name, i.e. opens type arguments (`Name <`), looking back to `from`. */
export function afterName(text: string, i: number, from = 0): boolean {
  const end = endOfText(text, i, from);
  return end > from && /[\w$]/u.test(text[end - 1] ?? '');
}

/**
 * Splits `text` at the top level (outside brackets, strings and comments) on `;`, `,` and line
 * breaks that end a member. Each part keeps its offset into `text` for doc comments.
 */
export function splitMembers(text: string): { part: string; at: number }[] {
  const parts: { part: string; at: number }[] = [];
  let start = 0;
  let i = 0;
  const push = (end: number): void => {
    const part = text.slice(start, end);
    if (part.trim() !== '') parts.push({ part, at: start });
    start = end + 1;
  };
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets, strings and comments
  while (i < text.length) {
    const skipped = skipTrivia(text, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    const c = text[i] ?? '';
    if (c === '(' || c === '[' || c === '{' || (c === '<' && afterName(text, i))) {
      i = matching(text, i) + 1;
      continue;
    }
    if (c === ';' || c === ',') push(i);
    else if (c === '\n' && endsMember(text, start, i)) push(i);
    i += 1;
  }
  push(text.length);
  return parts;
}

/** A line break ends a member unless the type goes on (`|`, `&`, `=>` around the break). */
function endsMember(text: string, start: number, at: number): boolean {
  const before = stripComments(text.slice(start, at)).trimEnd();
  if (!/:/u.test(before) && !/\(/u.test(before)) return false;
  if (/(?:[|&:=(,<]|=>)$/u.test(before)) return false;
  const after = text.slice(at + 1).trimStart();
  return !/^(?:[|&]|=>)/u.test(after);
}

export function stripComments(text: string): string {
  if (!text.includes('/')) return text;
  const out: string[] = [];
  let from = 0;
  let i = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over strings and comments
  while (i < text.length) {
    const c = text[i];
    if (c !== '/' && c !== '"' && c !== "'" && c !== '`') {
      i += 1;
      continue;
    }
    const skipped = skipTrivia(text, i);
    if (skipped === i) i += 1;
    else if (c === '/') {
      // a comment: dropped
      out.push(text.slice(from, i));
      i = skipped;
      from = i;
    } else i = skipped; // a string or template literal: kept as is
  }
  out.push(text.slice(from));
  return out.join('');
}

/**
 * Splits a type at the top level on `sep` (`|` or `&`). A leading separator (`| 'a' | 'b'`) is
 * allowed, as in TypeScript.
 */
export function splitTop(type: string, sep: '|' | '&'): string[] {
  const parts: string[] = [];
  let start = 0;
  let i = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets, strings and comments
  while (i < type.length) {
    const skipped = skipTrivia(type, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    const c = type[i] ?? '';
    if (c === '(' || c === '[' || c === '{' || (c === '<' && afterName(type, i))) {
      i = matching(type, i) + 1;
      continue;
    }
    if (c === sep && !(sep === '&' && type[i + 1] === '&')) {
      parts.push(type.slice(start, i));
      start = i + 1;
    }
    i += 1;
  }
  parts.push(type.slice(start));
  return parts.map((p) => p.trim()).filter((p) => p !== '');
}

/** Collapses whitespace, as Storybook shows a type in the table. */
export const squash = (text: string): string => stripComments(text).replaceAll(/\s+/gu, ' ').trim();

export const isArrayType = (t: string): boolean =>
  t.endsWith('[]') || /^(?:readonly\s|(?:Readonly)?Array<)/u.test(t);

export function isArrow(t: string): boolean {
  if (!t.startsWith('(') && !t.startsWith('<')) return false;
  const close = matching(t, t.indexOf('('));
  return /^\s*=>/u.test(t.slice(close + 1));
}

const PRIMITIVES = new Set(['string', 'number', 'boolean', 'bigint', 'symbol', 'any', 'unknown']);
const LITERAL = /^(?:'[^']*'|"[^"]*"|-?\d[\d_.]*)$/u;

/** A type in react-docgen-typescript's terms (`name`, `raw`, enum `value`s). */
export function describeType(text: string): DocgenType {
  // TypeScript prints `React.ReactNode` as `ReactNode`
  const all = squash(text)
    .replaceAll(/\bReact\.(?=[A-Z])/gu, '')
    .replaceAll(/'(?<inner>[^'"]*)'/gu, '"$<inner>"');
  // `x?: T | undefined` is shown as T, as TypeScript reports an optional prop
  const parts = splitTop(all, '|').filter((p) => p !== 'undefined');
  const raw = parts.join(' | ');
  if (parts.length > 1) {
    // `null` stays one of the choices (`'a' | 'b' | null`, `boolean | null`), as in Storybook 11.1
    const chosen = parts.filter((p) => p !== 'null');
    const nullable = chosen.length < parts.length;
    if (chosen.length > 0 && chosen.every((p) => LITERAL.test(p)))
      return { name: 'enum', raw, value: parts.map((value) => ({ value })) };
    if (parts.every((p) => p === 'true' || p === 'false')) return { name: 'boolean', raw };
    if (nullable && chosen.every((p) => p === 'boolean' || p === 'true' || p === 'false'))
      return { name: 'enum', raw, value: ['true', 'false', 'null'].map((value) => ({ value })) };
    return { name: 'union', raw, value: parts.map((p) => describeType(p)) };
  }
  const t = (parts[0] ?? raw).replace(/^\((?<inner>[\s\S]*)\)$/u, (whole, inner: string) =>
    matching(whole, 0) === whole.length - 1 ? inner : whole,
  );
  if (PRIMITIVES.has(t)) return { name: t };
  if (t === 'true' || t === 'false') return { name: 'boolean', raw: t };
  if (LITERAL.test(t)) return { name: 'enum', raw: t, value: [{ value: t }] };
  // As react-docgen-typescript: functions and arrays are named by their type text
  if (t === 'Function' || isArrow(t)) return { name: t, raw: t };
  if (isArrayType(t)) return { name: t, raw: t };
  if (t.startsWith('{') || t.startsWith('Record<') || t === 'object')
    return { name: 'object', raw: t };
  return { name: t, raw: t };
}
