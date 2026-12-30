/** Object literals of a CSF file, read from their text without executing it. */

import { codeMask } from './codeMask';

/** Source of the bracketed expression that starts at `start` (an opening `{`): to its own `}`. */
export function balanced(code: string, start: number): string {
  const mask = codeMask(code);
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that counts brackets and stops at the one that closes
  for (let i = start; i < mask.length; i += 1) {
    const c = mask[i];
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return code.slice(start, i + 1);
    }
  }
  return code.slice(start);
}

const OPEN = new Set(['{', '[', '(']);
const CLOSE = new Set(['}', ']', ')']);

/** Splits `body` at its top-level commas: not those inside brackets, strings or comments. */
function splitTopLevel(body: string): string[] {
  const mask = codeMask(body);
  const segments: string[] = [];
  let depth = 0;
  let segStart = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: a comma counts only outside brackets
  for (let i = 0; i < mask.length; i += 1) {
    const c = mask[i] ?? '';
    if (OPEN.has(c)) depth += 1;
    else if (CLOSE.has(c)) depth -= 1;
    else if (c === ',' && depth === 0) {
      segments.push(body.slice(segStart, i));
      segStart = i + 1;
    }
  }
  // A comment behind the last value is not part of it (`title: 'A' // note`)
  segments.push(body.slice(segStart, Math.max(segStart, mask.trimEnd().length)));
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
