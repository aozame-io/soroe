/** Object literals of a CSF file, read from their text without executing it. */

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
export function balanced(code: string, start: number): string {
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

const LEADING = String.raw`^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*`;
const PROP = new RegExp(
  String.raw`${LEADING}(?:(?<q>['"])(?<quoted>[^'"\n]+)\k<q>|(?<key>[A-Za-z_$][\w$]*))\s*:\s*(?<value>[\s\S]*)$`,
  'u',
);
/** `{ rows }` */
const SHORTHAND = new RegExp(String.raw`${LEADING}(?<key>[A-Za-z_$][\w$]*)\s*$`, 'u');
/** `{ render(args) { … } }` */
const METHOD = new RegExp(
  String.raw`${LEADING}(?<value>(?:async\s+)?(?:\*\s*)?(?<key>[A-Za-z_$][\w$]*)\s*(?:<[^()]*>\s*)?\([\s\S]*\})\s*$`,
  'u',
);

/** Recent results: the same object is asked about several times in a row (`title`, `id`, `tags`…). */
const propsCache = new Map<string, ReadonlyMap<string, string>>();

/** `method`: the value is the method as written (`render(args) { … }`). */
export type ObjectMember = { key: string; value: string; method?: true } | { spread: string };

/** The top-level members of an object literal, in order: `key: value` pairs, methods and `...spread`s. */
export function objectMembers(obj: string): ObjectMember[] {
  const body = obj.trim().replace(/^\{/u, '').replace(/\}$/u, '');
  return splitTopLevel(body).flatMap((seg): ObjectMember[] => {
    const spread = /^\s*\.\.\.(?<expr>[\s\S]+)$/u.exec(seg)?.groups?.['expr'];
    if (spread !== undefined) return [{ spread: spread.trim() }];
    const { key: name, quoted, value } = PROP.exec(seg)?.groups ?? {};
    const key = name ?? quoted;
    if (key !== undefined && value !== undefined) return [{ key, value: value.trim() }];
    const short = SHORTHAND.exec(seg)?.groups?.['key'];
    if (short !== undefined) return [{ key: short, value: short }];
    const method = METHOD.exec(seg)?.groups;
    return method === undefined
      ? []
      : [{ key: method['key'] ?? '', value: method['value'] ?? '', method: true }];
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
