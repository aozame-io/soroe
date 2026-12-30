/**
 * String-level helpers that read a CSF file without executing it.
 * Only literal values are understood (titles, tags, names); anything dynamic falls back to runtime.
 */

import { codeMask, stringsIn, unescape } from './codeMask';
import { atConstDecl, factsOf, IDENTIFIER } from './csfFacts';
import { balanced, topLevelProps } from './csfObject';

const STRING = /^(?<q>['"`])(?<s>(?:\\.|(?!\k<q>)[\s\S])*)\k<q>$/u;

/** The text of the string literal at `key`. A template with `${…}` is given as written. */
export function matchString(src: string, key: string): string | undefined {
  const raw = topLevelProps(src).get(key);
  if (raw === undefined) return undefined;
  const found = STRING.exec(raw.replace(/\s+as\s+const$/u, ''))?.groups;
  const text = found?.['s'];
  if (text === undefined) return undefined;
  return found?.['q'] === '`' && text.includes('${') ? text : unescape(text);
}

export function matchStringArray(src: string, key: string): string[] {
  const raw = topLevelProps(src).get(key);
  return raw?.startsWith('[') === true ? stringsIn(raw) : [];
}

/** The strings in `export const name = ['a', 'b']`, or `undefined` without one. */
export function exportedStrings(code: string, name: string): string[] | undefined {
  if (!code.includes(name)) return undefined;
  const list = new RegExp(
    String.raw`export\s+(?:const|let|var)\s+${name}\b[^=]*=\s*\[(?<items>[^\]]*)\]`,
    'du',
  ).exec(codeMask(code))?.indices?.groups?.['items'];
  return list === undefined ? undefined : stringsIn(code.slice(list[0], list[1]));
}

/** The names in `export const __namedExportsOrder = ['B', 'A']` (empty without one). */
export const namedExportsOrder = (code: string): string[] =>
  exportedStrings(code, '__namedExportsOrder') ?? [];

const CLASS_OR_ENUM = new RegExp(
  String.raw`export\s+(?:(?:abstract\s+)?class|(?:const\s+)?enum)\s+(?<name>${IDENTIFIER})`,
  'gu',
);

/** Exported classes and enums, such as an Angular component made for a story: never stories, as in Storybook. */
export const classesAndEnums = (code: string): Set<string> =>
  new Set(
    /\b(?:class|enum)\s/u.test(code)
      ? [...codeMask(code).matchAll(CLASS_OR_ENUM)].map((m) => m.groups?.['name'] ?? '')
      : [],
  );

/** Each character fits one branch only: with two, a long literal would take exponential time. */
const REGEXP_LITERAL =
  /^\/(?<body>(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\\n[])+)\/(?<flags>[dgimsuvy]*)$/u;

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

/** Pattern for this name and no longer one that holds it. */
const whole = (name: string): string =>
  String.raw`(?<![$\p{ID_Continue}])${name.replaceAll('$', String.raw`\$`)}(?![$\p{ID_Continue}])`;

/** `export default meta` and `export { meta as default }`. */
const DEFAULT_REF = new RegExp(
  String.raw`export\s+default\s+(?<name>${IDENTIFIER})|export\s*\{[^}]*?(?<![$\p{ID_Continue}])(?<alias>${IDENTIFIER})\s+as\s+default(?![$\p{ID_Continue}])`,
  'u',
);
/** The name of the meta, looked for in the mask of a file. */
function metaName(mask: string): string | undefined {
  const { name, alias } = DEFAULT_REF.exec(mask)?.groups ?? {};
  return name ?? alias ?? STORY_CALL.exec(mask)?.groups?.['name'];
}
const STORY_CALL = new RegExp(String.raw`=\s*(?<name>${IDENTIFIER})\.story\(`, 'u');

/**
 * Optional CSF Factory call in front of an object literal: `preview.meta({`, `meta.story({`,
 * `Primary.extend({`, and `definePreview({` of the preview file (Storybook's CSF 4). Stops at `;` / `=` so it never runs into the next statement.
 */
const FACTORY_CALL = String.raw`(?:(?:[^;=]*?\.(?:meta|story|extend)|definePreview)\(\s*)?`;

const DIRECT_META = new RegExp(String.raw`export\s+default\s+${FACTORY_CALL}\{`, 'u');

/**
 * Best-effort: find the object literal of `export default {...}`, `const meta = {...}` or
 * `const meta = preview.meta({...})`.
 */
export function extractMetaSource(code: string): string | undefined {
  const mask = codeMask(code);
  const direct = DIRECT_META.exec(mask);
  if (direct !== null) return balanced(code, direct.index + direct[0].length - 1);
  // CSF Factories need no default export: the meta is the receiver of `meta.story(…)`.
  const name = metaName(mask);
  if (name === undefined) return undefined;
  const decl = new RegExp(
    String.raw`(?:const|let|var)\s+${whole(name)}[^=]*=\s*${FACTORY_CALL}\{`,
    'u',
  ).exec(mask);
  return decl === null ? undefined : balanced(code, decl.index + decl[0].length - 1);
}

export function jsDocBefore(code: string, pos: number): string | undefined {
  if (pos <= 0 || pos >= code.length) return undefined;
  // Walks back over whitespace instead of copying everything in front of `pos` (called per export).
  let end = pos;
  // oxlint-disable-next-line no-restricted-syntax -- speed: steps back over spaces without copying the code in front of them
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
  const mask = codeMask(code);
  const name = metaName(mask);
  if (name !== undefined) {
    const decl = new RegExp(String.raw`(?:const|let|var)\s+${whole(name)}`, 'u').exec(mask);
    if (decl !== null) return decl.index;
  }
  return /export\s+default\b/u.exec(mask)?.index ?? -1;
}

export function exportPosition(code: string, name: string): number {
  const decl = factsOf(code).decls.get(name);
  if (decl !== undefined) return decl.index;
  const list = new RegExp(String.raw`export\s*\{[^}]*?${whole(name)}`, 'u').exec(codeMask(code));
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
  String.raw`export\s+const\s+${IDENTIFIER}[^=]*=\s*${FACTORY_CALL}\{`,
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
const EXTENDS = new RegExp(
  String.raw`export\s+const\s+${IDENTIFIER}[^=]*=\s*(?<parent>${IDENTIFIER})\.extend\(`,
  'uy',
);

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

const TEST_CALL = new RegExp(
  String.raw`(?:^|[;\n}])\s*(?<story>${IDENTIFIER})` +
    String.raw`\.test\(\s*(?<q>['"\x60])(?<name>(?:\\.|(?!\k<q>).)*)\k<q>\s*,`,
  'dgu',
);

/** `Primary.test('name', …)` calls (Storybook's experimental `.test`), per story, in order. */
export function findStoryTests(code: string): Map<string, string[]> {
  const tests = new Map<string, string[]>();
  if (!code.includes('.test(')) return tests;
  const mask = codeMask(code);
  [...code.matchAll(TEST_CALL)].forEach((m) => {
    const story = m.groups?.['story'];
    const name = m.groups?.['name'];
    // In a comment or a string the name is blank in the mask
    const inCode = mask[m.indices?.groups?.['story']?.[0] ?? 0] !== ' ';
    if (story !== undefined && name !== undefined && inCode)
      tests.set(story, [...(tests.get(story) ?? []), unescape(name)]);
  });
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
