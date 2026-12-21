/**
 * String-level helpers that read a CSF file without executing it.
 * Only literal values are understood (titles, tags, names); anything dynamic falls back to runtime.
 */

const QUOTES = new Set(['"', "'", '`']);

/** Index just past the string literal that starts at `start` (which must be a quote). */
function skipString(code: string, start: number): number {
  const quote = code[start];
  let i = start + 1;
  while (i < code.length && code[i] !== quote) i += code[i] === '\\' ? 2 : 1;
  return i + 1;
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
    if (c === '{') depth += 1;
    if (c === '}') {
      depth -= 1;
      if (depth === 0) return code.slice(start, i + 1);
    }
    i += 1;
  }
  return code.slice(start);
}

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
    if ('{[('.includes(c)) depth += 1;
    else if ('}])'.includes(c)) depth -= 1;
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

/** Split an object literal source into its top-level `key: rawValue` pairs. */
export function topLevelProps(obj: string): Map<string, string> {
  const props = new Map<string, string>();
  const body = obj.trim().replace(/^\{/u, '').replace(/\}$/u, '');
  for (const seg of splitTopLevel(body)) {
    const g = PROP.exec(seg)?.groups;
    const key = g?.['key'];
    const value = g?.['value'];
    if (key !== undefined && value !== undefined) props.set(key, value.trim());
  }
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

const DEFAULT_REF = /export\s+default\s+(?<name>[A-Za-z_$][\w$]*)/u;

/** Best-effort: find the object literal of `export default {...}` or `const meta = {...}`. */
export function extractMetaSource(code: string): string | undefined {
  const direct = /export\s+default\s+\{/u.exec(code);
  if (direct !== null) return balanced(code, direct.index + direct[0].length - 1);
  const name = DEFAULT_REF.exec(code)?.groups?.['name'];
  if (name === undefined) return undefined;
  const decl = new RegExp(`(?:const|let|var)\\s+${name}\\b[^=]*=\\s*\\{`, 'u').exec(code);
  return decl === null ? undefined : balanced(code, decl.index + decl[0].length - 1);
}

/** Markdown body of a `/** ... *\/` comment that ends right before `pos` (whitespace only in between). */
export function jsDocBefore(code: string, pos: number): string | undefined {
  if (pos <= 0 || pos >= code.length) return undefined;
  const before = code.slice(0, pos).trimEnd();
  if (!before.endsWith('*/')) return undefined;
  const start = before.lastIndexOf('/**');
  if (start === -1) return undefined;
  const body = before
    .slice(start + 3, -2)
    .split('\n')
    .map((line) => line.replace(/^\s*\* ?/u, ''))
    .join('\n')
    .trim();
  return body === '' ? undefined : body;
}

export function metaPosition(code: string): number {
  const name = DEFAULT_REF.exec(code)?.groups?.['name'];
  if (name !== undefined) {
    const decl = new RegExp(`(?:const|let|var)\\s+${name}\\b`, 'u').exec(code);
    if (decl !== null) return decl.index;
  }
  return /export\s+default\b/u.exec(code)?.index ?? -1;
}

export function exportPosition(code: string, name: string): number {
  const decl = new RegExp(
    `export\\s+(?:async\\s+)?(?:const|let|var|function\\*?|class)\\s+${name}\\b`,
    'u',
  ).exec(code);
  if (decl !== null) return decl.index;
  const list = new RegExp(`export\\s*\\{[^}]*\\b${name}\\b`, 'u').exec(code);
  return list === null ? Number.MAX_SAFE_INTEGER : list.index + list[0].length;
}

/** Original source text of a story export, shown in the docs "Show code" panel. */
export function extractStorySource(code: string, exportName: string): string | undefined {
  const decl = new RegExp(`export\\s+(?:const|let|var|function)\\s+${exportName}\\b`, 'u').exec(
    code,
  );
  if (decl === null) return undefined;
  const rest = code.slice(decl.index);
  const eq = /^[^=({]*=\s*\{/u.exec(rest);
  if (eq !== null && !eq[0].includes('=>')) {
    const end = decl.index + eq[0].length - 1;
    return `${(code.slice(decl.index, end) + balanced(code, end)).trim()};`;
  }
  const next = /\n(?:export|\/\*\*|\/\/)\s/u.exec(rest.slice(1));
  return (next === null ? rest : rest.slice(0, next.index + 1)).trim();
}

/** Object literal of `export const Primary = { ... }` (undefined for functions / other shapes). */
function storyObject(code: string, exportName: string): string | undefined {
  const decl = new RegExp(`export\\s+const\\s+${exportName}\\b[^=]*=\\s*\\{`, 'u').exec(code);
  return decl === null ? undefined : balanced(code, decl.index + decl[0].length - 1);
}

/** `export const Primary = { name: 'Main', ... }` or `Primary.storyName = '...'`. */
export function findStoryName(code: string, exportName: string): string | undefined {
  const assign = new RegExp(
    `\\b${exportName}\\.(?:storyName|name)\\s*=\\s*(?<q>['"\`])(?<s>(?:\\\\.|(?!\\k<q>).)*)\\k<q>`,
    'u',
  ).exec(code);
  const assigned = assign?.groups?.['s'];
  if (assigned !== undefined) return assigned;
  const obj = storyObject(code, exportName);
  return obj === undefined ? undefined : matchString(obj, 'name');
}

/** Literal `tags: [...]` of a story object. */
export function findStoryTags(code: string, exportName: string): string[] {
  return matchStringArray(storyObject(code, exportName) ?? '{}', 'tags');
}

/** `play` on a story object or assigned later (`Primary.play = …`): the story gets the `play-fn` tag. */
export function storyHasPlay(code: string, exportName: string): boolean {
  if (new RegExp(String.raw`\b${exportName}\.play\s*=`, 'u').test(code)) return true;
  return topLevelProps(storyObject(code, exportName) ?? '{}').has('play');
}
