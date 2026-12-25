/**
 * Tokens of a JS / TS / JSX file, enough to find and edit a story's `args` in place: strings,
 * templates, regular expressions and whole JSX elements are one token each and comments are left
 * out, so that nothing inside them is taken for code. The file's own formatting stays as it is.
 */

type Token = {
  kind: 'word' | 'number' | 'string' | 'template' | 'regexp' | 'jsx' | 'punct';
  text: string;
  start: number;
  end: number;
};

/** The file has something the tokenizer does not understand (an unterminated string, …). */
export class SyntaxNotUnderstoodError extends Error {
  override name = 'SyntaxNotUnderstoodError';
}

/** After these words an expression starts, so `/` opens a regular expression and `<` an element. */
const BEFORE_EXPRESSION = new Set(
  'return typeof case do else in of new delete void throw yield await default instanceof'.split(
    ' ',
  ),
);
const WORD = /[\p{ID_Start}$_#@][\p{ID_Continue}$\u200C\u200D]*/uy;
const NUMBER = /(?:0[xob][\da-f_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:e[+-]?\d+)?)n?/iuy;
const REGEXP = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\/[a-z]*/uy;
const STRING = /'(?:\\[\s\S]|[^'\\\n])*'|"(?:\\[\s\S]|[^"\\\n])*"/uy;
const SPACE = /(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+/uy;
/** `=` must not be confused with these; `<` and `>` stay single for the sake of type arguments. */
const OPERATOR = /[=]>|={2,3}|!={1,2}|[<>]=|\.{3}|\?\.|\?\?=?|&&=?|\|\|=?|\+\+|--|[-+*/%&|^]=/uy;
const TAG_NAME = /[A-Za-z_$][\w$.:-]*/uy;

function matchAt(re: RegExp, code: string, at: number): string | undefined {
  re.lastIndex = at;
  return re.exec(code)?.[0];
}

function startsExpression(prev: Token | undefined): boolean {
  if (prev === undefined) return true;
  if (prev.kind === 'word') return BEFORE_EXPRESSION.has(prev.text);
  return prev.kind === 'punct' && ![')', ']', '}', '++', '--'].includes(prev.text);
}

/** Index just past the template literal that starts at `start`. */
function templateEnd(code: string, start: number, jsx: boolean): number {
  let i = start + 1;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `${…}`
  while (i < code.length) {
    if (code[i] === '`') return i + 1;
    if (code[i] === '\\') i += 2;
    else if (code.startsWith('${', i)) i = scan(code, i + 1, jsx, true).end;
    else i += 1;
  }
  throw new SyntaxNotUnderstoodError('unterminated template');
}

/** Index just past the opening tag that starts at `start`, and whether it closes itself. */
function openingTag(
  code: string,
  start: number,
): { end: number; name: string; closed: boolean } | undefined {
  const name = matchAt(TAG_NAME, code, start + 1) ?? '';
  let i = start + 1 + name.length;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over attribute values
  while (i < code.length) {
    const c = code[i] ?? '';
    if (c === '>') return { end: i + 1, name, closed: false };
    if (code.startsWith('/>', i)) return { end: i + 2, name, closed: true };
    if (c === '{') i = scan(code, i, true, true).end;
    else if (c === '"' || c === "'") {
      const close = code.indexOf(c, i + 1);
      if (close === -1) return undefined;
      i = close + 1;
    } else {
      const skipped = matchAt(SPACE, code, i) ?? matchAt(TAG_NAME, code, i) ?? (c === '=' ? c : '');
      // `<T,>(value: T) => …` and other type parameters
      if (skipped === '') return undefined;
      i += skipped.length;
    }
  }
  return undefined;
}

/** Index just past the JSX element that starts at `start`; `undefined` when it is not one. */
function jsxEnd(code: string, start: number): number | undefined {
  const tag = openingTag(code, start);
  if (tag === undefined || tag.closed) return tag?.end;
  let i = tag.end;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over the elements and `{…}` inside
  while (i < code.length) {
    if (code.startsWith('</', i)) {
      const close = code.indexOf('>', i);
      return code.slice(i + 2, close).trim() === tag.name ? close + 1 : undefined;
    }
    if (code[i] === '<') {
      const end = jsxEnd(code, i);
      if (end === undefined) return undefined;
      i = end;
    } else i = code[i] === '{' ? scan(code, i, true, true).end : i + 1;
  }
  return undefined;
}

/** A `<` where an expression starts: a JSX element, or type parameters when it does not end. */
function jsxToken(code: string, start: number): string | undefined {
  try {
    const end = jsxEnd(code, start);
    return end === undefined ? undefined : code.slice(start, end);
  } catch {
    return undefined;
  }
}

function readToken(
  code: string,
  i: number,
  jsx: boolean,
  prev: Token | undefined,
): Pick<Token, 'kind' | 'text'> {
  const c = code[i] ?? '';
  if (c === '`') return { kind: 'template', text: code.slice(i, templateEnd(code, i, jsx)) };
  if (c === '"' || c === "'") {
    const text = matchAt(STRING, code, i);
    if (text === undefined) throw new SyntaxNotUnderstoodError('unterminated string');
    return { kind: 'string', text };
  }
  const number = matchAt(NUMBER, code, i);
  if (number !== undefined) return { kind: 'number', text: number };
  const word = matchAt(WORD, code, i);
  if (word !== undefined) return { kind: 'word', text: word };
  if (startsExpression(prev)) {
    const regexp = c === '/' ? matchAt(REGEXP, code, i) : undefined;
    if (regexp !== undefined) return { kind: 'regexp', text: regexp };
    const element = c === '<' && jsx ? jsxToken(code, i) : undefined;
    if (element !== undefined) return { kind: 'jsx', text: element };
  }
  return { kind: 'punct', text: matchAt(OPERATOR, code, i) ?? c };
}

/** Tokens from `from`; with `block`, only up to the bracket that closes the one at `from`. */
function scan(
  code: string,
  from: number,
  jsx: boolean,
  block: boolean,
): { tokens: Token[]; end: number } {
  const tokens: Token[] = [];
  let depth = 0;
  let i = from;
  // oxlint-disable-next-line no-restricted-syntax -- a tokenizer: where a token ends is known only once it is read
  for (;;) {
    i += matchAt(SPACE, code, i)?.length ?? 0;
    if (i >= code.length) break;
    const token = readToken(code, i, jsx, tokens.at(-1));
    tokens.push({ ...token, start: i, end: i + token.text.length });
    i += token.text.length;
    if (token.kind !== 'punct') continue;
    if ('([{'.includes(token.text)) depth += 1;
    else if (')]}'.includes(token.text)) depth -= 1;
    if (block && depth === 0) return { tokens, end: i };
  }
  if (depth !== 0 || block) throw new SyntaxNotUnderstoodError('unbalanced brackets');
  return { tokens, end: i };
}

export type Tokens = {
  code: string;
  list: readonly Token[];
  /** Index of the closing bracket for each opening one. */
  closing: ReadonlyMap<number, number>;
};

export function tokenize(code: string, jsx: boolean): Tokens {
  const list = scan(code, 0, jsx, false).tokens;
  const closing = new Map<number, number>();
  const open: number[] = [];
  list.forEach(({ kind, text }, i) => {
    if (kind !== 'punct') return;
    if ('([{'.includes(text)) open.push(i);
    else if (')]}'.includes(text)) closing.set(open.pop() ?? -1, i);
  });
  return { code, list, closing };
}

const isPunct = (t: Token | undefined, text: string): boolean =>
  t?.kind === 'punct' && t.text === text;

/** What can follow the `>` of type arguments (`fn<A, B>(…)`, `x as Record<K, V>,`). */
const AFTER_TYPE_ARGS = new Set(['(', ')', ']', '}', ',', ';', ':', '.', '=']);

/** Index of the `>` closing the type arguments that open at `i`; `undefined` for a comparison. */
function typeArgsEnd({ list, closing }: Tokens, i: number): number | undefined {
  if (list[i - 1]?.kind !== 'word') return undefined;
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- jumps over what is in brackets
  for (let j = i; j < list.length; j = (closing.get(j) ?? j) + 1) {
    const t = list[j];
    if (isPunct(t, '<')) depth += 1;
    else if (isPunct(t, '>')) depth -= 1;
    else if (isPunct(t, ';')) return undefined;
    if (depth > 0) continue;
    const after = list[j + 1];
    const ends =
      after === undefined || after.kind === 'template' || AFTER_TYPE_ARGS.has(after.text);
    return ends ? j : undefined;
  }
  return undefined;
}

/**
 * Index after the token at `i`, over the brackets or type arguments it opens: a walk with `next`
 * only sees the tokens of its own level.
 */
export function next(tokens: Tokens, i: number): number {
  const over = isPunct(tokens.list[i], '<') ? typeArgsEnd(tokens, i) : tokens.closing.get(i);
  return (over ?? i) + 1;
}

/** Whether the tokens from `i` read `texts`. */
export function reads({ list }: Tokens, i: number, ...texts: string[]): boolean {
  return texts.every((text, n) => {
    const t = list[i + n];
    return t?.text === text && (t.kind === 'word' || t.kind === 'punct');
  });
}
