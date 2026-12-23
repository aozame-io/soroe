/**
 * A small reader for TypeScript / JSX source text: just enough to find components, their props
 * types and the members of those types. It skips strings, template literals and comments, and
 * matches brackets; it is not a full parser (docgen only needs declarations at the top level).
 */

import type { DocgenType } from './types';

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

/** Whether `text[i]` (a `<`) follows a name, i.e. opens type arguments (`Name <`). */
function afterName(text: string, i: number): boolean {
  let k = i - 1;
  while (k >= 0 && /\s/u.test(text[k] ?? '')) k -= 1;
  return k >= 0 && /[\w$]/u.test(text[k] ?? '');
}

/** The `/** … *\/` comment that ends right before `at` (only whitespace and `//` comments between), as lines. */
function commentLines(src: string, at: number): string[] {
  let end = at;
  for (;;) {
    while (end > 0 && /\s/u.test(src[end - 1] ?? '')) end -= 1;
    // line comments between the JSDoc and the declaration (lint directives) are skipped, as in TypeScript
    const lineStart = src.lastIndexOf('\n', end - 1) + 1;
    if (!src.slice(lineStart, end).trimStart().startsWith('//')) break;
    end = lineStart;
  }
  if (!src.slice(0, end).endsWith('*/')) return [];
  const start = src.lastIndexOf('/**', end);
  if (start === -1) return [];
  return src
    .slice(start + 3, end - 2)
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s?/u, ''));
}

/** Where tags start in a JSDoc text: `@name` after whitespace, outside `code` and `{@link …}`. */
function tagStarts(text: string): number[] {
  const out: number[] = [];
  let code = false;
  let braces = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '`') code = !code;
    else if (!code && c === '{') braces += 1;
    else if (!code && c === '}') braces = Math.max(0, braces - 1);
    else if (
      c === '@' &&
      !code &&
      braces === 0 &&
      /^\s?$/u.test(text[i - 1] ?? '') &&
      /[A-Za-z]/u.test(text[i + 1] ?? '')
    )
      out.push(i);
  }
  return out;
}

/**
 * The JSDoc comment right before `at`: its description (up to the first `@tag`, as TypeScript
 * reads it, also mid-line: `Size @default 'md'`) and its tags (`{ default: ["'md'"] }`).
 */
export function jsDoc(
  src: string,
  at: number,
): { description: string; tags: Record<string, string[]> } {
  return jsDocText(commentLines(src, at).join('\n'));
}

/** The description and tags of a doc comment's text (without its `*` margin). */
export function jsDocText(text: string): { description: string; tags: Record<string, string[]> } {
  const starts = tagStarts(text);
  const description = text.slice(0, starts[0] ?? text.length).trim();
  const tags: Record<string, string[]> = {};
  for (const [i, start] of starts.entries()) {
    const m = /^@(?<name>[\w-]+)(?<text>[\s\S]*)$/u.exec(text.slice(start, starts[i + 1]));
    if (m?.groups !== undefined)
      (tags[m.groups['name'] ?? ''] ??= []).push((m.groups['text'] ?? '').trim());
  }
  return { description, tags };
}

/** The description of the JSDoc comment right before `at`. */
export const docComment = (src: string, at: number): string => jsDoc(src, at).description;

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
