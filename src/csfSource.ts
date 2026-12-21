/**
 * String-level helpers that read a CSF file without executing it.
 * Only literal values are understood (titles, tags, names); anything dynamic falls back to runtime.
 */

import { atConstDecl, factsOf } from './csfFacts';

const QUOTES = new Set(['"', "'", '`']);

/** Index just past the string literal that starts at `start` (which must be a quote). */
function skipString(code: string, start: number): number {
  const quote = code[start];
  let i = start + 1;
  while (i < code.length && code[i] !== quote) i += code[i] === '\\' ? 2 : 1;
  return i + 1;
}

/**
 * Index just past the comment that starts at `start`, or `start` when none does. Comments are
 * skipped like strings: an apostrophe in `// it's` would otherwise open a string.
 */
function skipComment(code: string, start: number): number {
  if (code[start] !== '/') return start;
  if (code[start + 1] === '/') {
    const end = code.indexOf('\n', start + 2);
    return end === -1 ? code.length : end;
  }
  if (code[start + 1] === '*') {
    const end = code.indexOf('*/', start + 2);
    return end === -1 ? code.length : end + 2;
  }
  return start;
}

/** Source of the bracketed expression that starts at `start` (an opening `{`), quotes respected. */
function balanced(code: string, start: number): string {
  let depth = 0;
  let i = start;
  while (i < code.length) {
    const c = code[i] ?? '';
    if (QUOTES.has(c)) {
      i = skipString(code, i);
      continue;
    }
    const afterComment = skipComment(code, i);
    if (afterComment !== i) {
      i = afterComment;
      continue;
    }
    if (c === '{') depth += 1;
    if (c === '}') {
      depth -= 1;
      if (depth === 0) return code.slice(start, i + 1);
    }
    i += 1;
  }
  return code.slice(start);
}

const OPEN = new Set(['{', '[', '(']);
const CLOSE = new Set(['}', ']', ')']);

/** Splits `body` at top-level commas (ignores commas inside brackets and strings). */
function splitTopLevel(body: string): string[] {
  const segments: string[] = [];
  let depth = 0;
  let segStart = 0;
  let i = 0;
  while (i < body.length) {
    const c = body[i] ?? '';
    if (QUOTES.has(c)) {
      i = skipString(body, i);
      continue;
    }
    const afterComment = skipComment(body, i);
    if (afterComment !== i) {
      i = afterComment;
      continue;
    }
    if (OPEN.has(c)) depth += 1;
    else if (CLOSE.has(c)) depth -= 1;
    else if (c === ',' && depth === 0) {
      segments.push(body.slice(segStart, i));
      segStart = i + 1;
    }
    i += 1;
  }
  segments.push(body.slice(segStart));
  return segments;
}

const PROP =
  /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(?<q>['"]?)(?<key>[A-Za-z_$][\w$]*)\k<q>\s*:\s*(?<value>[\s\S]*)$/u;

/** Recent results: the same object is asked about several times in a row (`title`, `id`, `tags`…). */
const propsCache = new Map<string, ReadonlyMap<string, string>>();

export type ObjectMember = { key: string; value: string } | { spread: string };

/** The top-level members of an object literal, in order: `key: value` pairs and `...spread`s. */
export function objectMembers(obj: string): ObjectMember[] {
  const body = obj.trim().replace(/^\{/u, '').replace(/\}$/u, '');
  return splitTopLevel(body).flatMap((seg): ObjectMember[] => {
    const spread = /^\s*\.\.\.(?<expr>[\s\S]+)$/u.exec(seg)?.groups?.['expr'];
    if (spread !== undefined) return [{ spread: spread.trim() }];
    const { key, value } = PROP.exec(seg)?.groups ?? {};
    return key === undefined || value === undefined ? [] : [{ key, value: value.trim() }];
  });
}

/** Split an object literal source into its top-level `key: rawValue` pairs. */
export function topLevelProps(obj: string): ReadonlyMap<string, string> {
  const cached = propsCache.get(obj);
  if (cached !== undefined) return cached;
  const props = new Map(objectMembers(obj).flatMap((m) => ('key' in m ? [[m.key, m.value]] : [])));
  if (propsCache.size >= 64) propsCache.clear();
  propsCache.set(obj, props);
  return props;
}

const STRING = /^(?<q>['"`])(?<s>(?:\\.|(?!\k<q>)[\s\S])*)\k<q>$/u;
const STRINGS = /(?<q>['"`])(?<s>(?:\\.|(?!\k<q>).)*)\k<q>/gu;

export function matchString(src: string, key: string): string | undefined {
  const raw = topLevelProps(src).get(key);
  if (raw === undefined) return undefined;
  return STRING.exec(raw.replace(/\s+as\s+const$/u, ''))?.groups?.['s'];
}

export function matchStringArray(src: string, key: string): string[] {
  const raw = topLevelProps(src).get(key);
  if (raw?.startsWith('[') !== true) return [];
  return [...raw.matchAll(STRINGS)].flatMap((m) => m.groups?.['s'] ?? []);
}

const REGEXP_LITERAL = /^\/(?<body>(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\\n])+)\/(?<flags>[dgimsuvy]*)$/u;

/**
 * `includeStories` / `excludeStories` of the meta: a string array or a RegExp literal, the two forms
 * Storybook reads statically. `undefined` when the key is missing or written another way.
 */
export function matchStoryFilter(src: string, key: string): string[] | RegExp | undefined {
  const raw = topLevelProps(src).get(key);
  if (raw === undefined) return undefined;
  const literal = REGEXP_LITERAL.exec(raw)?.groups;
  if (literal !== undefined) {
    try {
      return new RegExp(literal['body'] ?? '', literal['flags']);
    } catch {
      return undefined;
    }
  }
  const strings = matchStringArray(src, key);
  return strings.length > 0 ? strings : undefined;
}

const DEFAULT_REF = /export\s+default\s+(?<name>[A-Za-z_$][\w$]*)/u;
const STORY_CALL = /[=]\s*(?<name>[A-Za-z_$][\w$]*)\.story\(/u;

/**
 * Optional CSF Factory call in front of an object literal: `preview.meta({`, `meta.story({`,
 * `Primary.extend({` (Storybook's CSF 4). Stops at `;` / `=` so it never runs into the next statement.
 */
const FACTORY_CALL = String.raw`(?:[^;=]*?\.(?:meta|story|extend)\(\s*)?`;

/**
 * Best-effort: find the object literal of `export default {...}`, `const meta = {...}` or
 * `const meta = preview.meta({...})`.
 */
export function extractMetaSource(code: string): string | undefined {
  const direct = new RegExp(String.raw`export\s+default\s+${FACTORY_CALL}\{`, 'u').exec(code);
  if (direct !== null) return balanced(code, direct.index + direct[0].length - 1);
  // CSF Factories need no default export: the meta is the receiver of `meta.story(…)`.
  const name = DEFAULT_REF.exec(code)?.groups?.['name'] ?? STORY_CALL.exec(code)?.groups?.['name'];
  if (name === undefined) return undefined;
  const decl = new RegExp(
    String.raw`(?:const|let|var)\s+${name}\b[^=]*=\s*${FACTORY_CALL}\{`,
    'u',
  ).exec(code);
  return decl === null ? undefined : balanced(code, decl.index + decl[0].length - 1);
}

export function jsDocBefore(code: string, pos: number): string | undefined {
  if (pos <= 0 || pos >= code.length) return undefined;
  // Walks back over whitespace instead of copying everything in front of `pos` (called per export).
  let end = pos;
  while (end > 0 && /\s/u.test(code[end - 1] ?? '')) end -= 1;
  if (!code.startsWith('*/', end - 2)) return undefined;
  const start = code.lastIndexOf('/**', end - 3);
  if (start === -1) return undefined;
  const body = code
    .slice(start + 3, end - 2)
    .split('\n')
    .map((line) => line.replace(/^\s*\* ?/u, ''))
    .join('\n')
    .trim();
  return body === '' ? undefined : body;
}

export function metaPosition(code: string): number {
  const name = DEFAULT_REF.exec(code)?.groups?.['name'] ?? STORY_CALL.exec(code)?.groups?.['name'];
  if (name !== undefined) {
    const decl = new RegExp(`(?:const|let|var)\\s+${name}\\b`, 'u').exec(code);
    if (decl !== null) return decl.index;
  }
  return /export\s+default\b/u.exec(code)?.index ?? -1;
}

export function exportPosition(code: string, name: string): number {
  const decl = factsOf(code).decls.get(name);
  if (decl !== undefined) return decl.index;
  const list = new RegExp(`export\\s*\\{[^}]*\\b${name}\\b`, 'u').exec(code);
  return list === null ? Number.MAX_SAFE_INTEGER : list.index + list[0].length;
}

/** Original source text of a story export, shown in the docs "Show code" panel. */
export function extractStorySource(code: string, exportName: string): string | undefined {
  const decl = factsOf(code).decls.get(exportName);
  if (decl?.plain !== true) return undefined;
  const rest = code.slice(decl.index);
  const eq = /^[^=({]*=\s*\{/u.exec(rest);
  if (eq !== null && !eq[0].includes('=>')) {
    const end = decl.index + eq[0].length - 1;
    return `${(code.slice(decl.index, end) + balanced(code, end)).trim()};`;
  }
  const next = /\n(?:export|\/\*\*|\/\/)\s/u.exec(rest.slice(1));
  return (next === null ? rest : rest.slice(0, next.index + 1)).trim();
}

/**
 * Object literal of `export const Primary = { ... }` or `= meta.story({ ... })` (undefined for
 * functions / other shapes).
 */
const STORY_OBJECT = new RegExp(
  String.raw`export\s+const\s+[A-Za-z_$][\w$]*\b[^=]*=\s*${FACTORY_CALL}\{`,
  'uy',
);

export function storyObject(code: string, exportName: string): string | undefined {
  const { objects } = factsOf(code);
  if (objects.has(exportName)) return objects.get(exportName);
  const decl = atConstDecl(code, exportName, STORY_OBJECT);
  const obj = decl === null ? undefined : balanced(code, decl.index + decl[0].length - 1);
  objects.set(exportName, obj);
  return obj;
}

/** `export const Primary = { name: 'Main', ... }` or `Primary.storyName = '...'`. */
export function findStoryName(code: string, exportName: string): string | undefined {
  const assigned = factsOf(code).assignedNames.get(exportName);
  if (assigned !== undefined) return assigned;
  const obj = storyObject(code, exportName);
  return obj === undefined ? undefined : matchString(obj, 'name');
}

/** `export const Big = Primary.extend({ … })`: the story it extends. */
const EXTENDS =
  /export\s+const\s+[A-Za-z_$][\w$]*\b[^=]*=\s*(?<parent>[A-Za-z_$][\w$]*)\.extend\(/uy;

function extendedFrom(code: string, exportName: string): string | undefined {
  return atConstDecl(code, exportName, EXTENDS)?.groups?.['parent'];
}

/** Literal `tags: [...]` of a story object, after the tags of the story it extends (if any). */
export function findStoryTags(
  code: string,
  exportName: string,
  seen = new Set<string>(),
): string[] {
  const own = matchStringArray(storyObject(code, exportName) ?? '{}', 'tags');
  const parent = extendedFrom(code, exportName);
  if (parent === undefined || seen.has(parent)) return own;
  seen.add(exportName);
  return [...findStoryTags(code, parent, seen), ...own];
}

/** `Primary.test('name', …)` calls (Storybook's experimental `.test`), per story, in order. */
export function findStoryTests(code: string): Map<string, string[]> {
  const tests = new Map<string, string[]>();
  const call =
    /(?:^|[;\n}])\s*(?<story>[A-Za-z_$][\w$]*)\.test\(\s*(?<q>['"`])(?<name>(?:\\.|(?!\k<q>).)*)\k<q>\s*,/gu;
  for (const m of code.matchAll(call)) {
    const story = m.groups?.['story'];
    const name = m.groups?.['name'];
    if (story !== undefined && name !== undefined)
      tests.set(story, [...(tests.get(story) ?? []), name]);
  }
  return tests;
}

/** `play` on a story object or assigned later (`Primary.play = …`): the story gets the `play-fn` tag. */
export function storyHasPlay(code: string, exportName: string, seen = new Set<string>()): boolean {
  if (factsOf(code).playAssigned.has(exportName)) return true;
  if (topLevelProps(storyObject(code, exportName) ?? '{}').has('play')) return true;
  const parent = extendedFrom(code, exportName);
  if (parent === undefined || seen.has(parent)) return false;
  seen.add(exportName);
  return storyHasPlay(code, parent, seen);
}
