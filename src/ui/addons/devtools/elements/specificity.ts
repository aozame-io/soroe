/** How strong a selector is: `[ids, classes, tags]`, as in Selectors Level 4. */
export type Specificity = readonly [ids: number, classes: number, tags: number];

const NONE: Specificity = [0, 0, 0];

const add = (a: Specificity, b: Specificity): Specificity => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
export const compareSpecificity = (a: Specificity, b: Specificity): number =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Splits at `separator`, but not inside brackets or quotes. */
export function splitOutside(text: string, separator: string): string[] {
  const parts = [''];
  let depth = 0;
  let quote = '';
  let escaped = false;
  // Letter by letter: what splits and groups is never part of a longer character
  text.split('').forEach((c) => {
    const isEnd = c === separator && depth === 0 && quote === '' && !escaped;
    if (isEnd) {
      parts.push('');
      return;
    }
    parts[parts.length - 1] += c;
    if (escaped) escaped = false;
    else if (c === '\\') escaped = true;
    else if (quote !== '') quote = c === quote ? '' : quote;
    else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth -= 1;
  });
  return parts.map((part) => part.trim()).filter((part) => part !== '');
}

const NAME = String.raw`(?:[\w-]|[^\x00-\x7f]|\\[\da-f]{1,6}\s?|\\.)+`;
/** One simple selector at the start of the text. */
const SIMPLE = new RegExp(
  String.raw`^(?:(?<id>#${NAME})|(?<attr>\.${NAME}|\[[^\]]*\])|(?<element>::${NAME})|:(?<pseudo>${NAME})|(?<tag>${NAME})|[\s\S])`,
  'iu',
);
/** Written with one colon, for old browsers. */
const OLD_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);
/** As strong as the strongest selector in their brackets. */
const AS_ARGUMENT = new Set(['is', 'not', 'has', 'matches', '-webkit-any', '-moz-any']);

/** The text in the brackets that `text` starts with, or nothing. */
function bracketed(text: string): string | undefined {
  if (!text.startsWith('(')) return undefined;
  let depth = 0;
  const end = text.split('').findIndex((c) => {
    if (c === '(') depth += 1;
    if (c === ')') depth -= 1;
    return depth === 0;
  });
  return text.slice(1, end === -1 ? undefined : end);
}

const strongest = (list: string): Specificity =>
  splitOutside(list, ',').map(specificityOf).toSorted(compareSpecificity).at(-1) ?? NONE;

/** Of one selector, without commas outside of brackets. */
export function specificityOf(selector: string): Specificity {
  const match = SIMPLE.exec(selector);
  if (match === null) return NONE;
  const { id, attr, element, pseudo, tag } = match.groups ?? {};
  const rest = selector.slice(match[0].length);
  if (pseudo !== undefined) {
    const inner = bracketed(rest);
    const after = inner === undefined ? rest : rest.slice(inner.length + 2);
    const name = pseudo.toLowerCase();
    let own: Specificity = OLD_ELEMENTS.has(name) ? [0, 0, 1] : [0, 1, 0];
    if (name === 'where') own = NONE;
    else if (inner !== undefined && AS_ARGUMENT.has(name)) own = strongest(inner);
    else if (inner !== undefined && name === 'host') own = add(own, strongest(inner));
    return add(own, specificityOf(after));
  }
  if (id !== undefined) return add([1, 0, 0], specificityOf(rest));
  if (attr !== undefined) return add([0, 1, 0], specificityOf(rest));
  if (element !== undefined || tag !== undefined) return add([0, 0, 1], specificityOf(rest));
  return specificityOf(rest);
}
