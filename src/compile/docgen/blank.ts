/**
 * Source text with what could confuse bracket matching blanked out, at the same offsets: strings,
 * template literals, regular expressions and comments. A class body holds whole methods, where a
 * quote in a regular expression or a brace in a string would otherwise throw off its end.
 */

/** After these a `/` starts a regular expression, not a division. */
const BEFORE_REGEX =
  /(?:^|[([{,;:=!&|?+\-*%<>~^]|\b(?:return|typeof|case|in|of|do|else|void|throw|await|yield))$/u;

export type Blanked = {
  /** The text with strings (quotes kept), templates, regular expressions and comments as spaces. */
  code: string;
  /** Where each comment starts and ends. */
  comments: [number, number][];
};

function regexEnd(src: string, start: number): number {
  let inClass = false;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: a slash ends the pattern only outside `[…]`
  for (let i = start + 1; i < src.length; i += 1) {
    const c = src[i];
    if (c === '\n') return start + 1;
    if (c === '\\') i += 1;
    else if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    else if (c === '/' && !inClass) return i + 1;
  }
  return start + 1;
}

/** Index just past the template literal starting at `start` (its `${…}` may hold templates). */
function templateEnd(src: string, start: number): number {
  let i = start + 1;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `${…}`
  while (i < src.length && src[i] !== '`') {
    if (src[i] === '\\') i += 2;
    else if (src[i] === '$' && src[i + 1] === '{') i = expressionEnd(src, i + 2);
    else i += 1;
  }
  return i + 1;
}

/** Index just past the `}` that ends the `${` expression whose code starts at `start`. */
function expressionEnd(src: string, start: number): number {
  let depth = 0;
  let i = start;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over strings, comments and templates
  while (i < src.length) {
    const c = src[i];
    const end = tokenEnd(src, i, start);
    if (end !== i) {
      i = end;
      continue;
    }
    if (c === '{') depth += 1;
    else if (c === '}') {
      if (depth === 0) return i + 1;
      depth -= 1;
    }
    i += 1;
  }
  return i;
}

/** Index just past the string, template, regular expression or comment at `i`, or `i` if none. */
function tokenEnd(src: string, i: number, from: number): number {
  const c = src[i];
  if (c === '"' || c === "'") {
    let j = i + 1;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner: a backslash takes the next sign with it
    while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
    return j + 1;
  }
  if (c === '`') return templateEnd(src, i);
  if (c !== '/') return i;
  if (src[i + 1] === '/') {
    const end = src.indexOf('\n', i);
    return end === -1 ? src.length : end;
  }
  if (src[i + 1] === '*') {
    const end = src.indexOf('*/', i + 2);
    return end === -1 ? src.length : end + 2;
  }
  return BEFORE_REGEX.test(src.slice(Math.max(from, i - 40), i).trimEnd()) ? regexEnd(src, i) : i;
}

/** One space per UTF-16 unit, so that positions in the blanked text stay those of the source. */
const spaces = (text: string): string => text.replaceAll(/[^\n]/gu, (c) => ' '.repeat(c.length));

export function blank(src: string): Blanked {
  const out: string[] = [];
  const comments: [number, number][] = [];
  let last = 0;
  let i = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps from token to token
  while (i < src.length) {
    const c = src[i];
    if (c !== '"' && c !== "'" && c !== '`' && c !== '/') {
      i += 1;
      continue;
    }
    const end = Math.min(src.length, tokenEnd(src, i, 0));
    if (end === i) {
      i += 1;
      continue;
    }
    const comment = c === '/' && (src[i + 1] === '/' || src[i + 1] === '*');
    if (comment) comments.push([i, end]);
    out.push(
      src.slice(last, i),
      comment || c === '/' ? spaces(src.slice(i, end)) : `"${spaces(src.slice(i + 1, end - 1))}"`,
    );
    last = end;
    i = end;
  }
  out.push(src.slice(last));
  return { code: out.join(''), comments };
}

/**
 * `blank(src).code` with the expressions inside template literals kept (`${…}`): where a name in a
 * Lit template can be looked for.
 */
export function blankTemplates(src: string): string {
  const { code } = blank(src);
  let out = code;
  const put = (at: number, text: string): void => {
    out = out.slice(0, at) + text + out.slice(at + text.length);
  };
  let i = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps from token to token
  while (i < src.length) {
    const end = tokenEnd(src, i, 0);
    if (src[i] !== '`') {
      i = Math.max(end, i + 1);
      continue;
    }
    let j = i + 1;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `${…}`
    while (j < end - 1) {
      if (src[j] === '\\') j += 2;
      else if (src[j] === '$' && src[j + 1] === '{') {
        const stop = expressionEnd(src, j + 2);
        put(j, `\${${blankTemplates(src.slice(j + 2, stop - 1))}}`);
        j = stop;
      } else j += 1;
    }
    i = end;
  }
  return out;
}

const CLOSING: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

/** Index of the bracket closing the one at `open` in blanked code. */
export function closing(code: string, open: number): number {
  const stack: string[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- speed: a scanner that stops at the bracket that closes, called for nearly every bracket
  for (let i = open; i < code.length; i += 1) {
    const c = code[i] ?? '';
    const close = CLOSING[c];
    if (close !== undefined) stack.push(close);
    else if (c === stack.at(-1)) {
      stack.pop();
      if (stack.length === 0) return i;
    }
  }
  return code.length;
}
