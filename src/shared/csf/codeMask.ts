/**
 * The text of a module with everything that is not code blanked out, at the same offsets: comments,
 * and the contents of strings, templates and regular expressions (their quotes and slashes stay).
 * A story file is read from its text, and `export default {` in a comment or a `}` in a string must
 * not be taken for code. Search in the mask, then read values from the original at the same place.
 *
 * It is not a parser. Text between JSX tags is told from code by two rules: a `'` or `"` right
 * after a letter opens nothing (`Kid's menu`), and neither does one with no partner on its line.
 */

/** Words a string may follow without a space (`return'x'`). */
const WORD_BEFORE_STRING =
  /(?:^|[^$\p{ID_Continue}])(?:return|case|typeof|in|of|void|throw|await|yield|else|do|new|delete|instanceof|default|export|from|import|as|extends)$/u;
/** After these a `/` starts a regular expression, not a division or a closing tag. */
const BEFORE_REGEX =
  /(?:^|[([{,;:=!&|?+\-*%~^]|(?<![$\p{ID_Continue}])(?:return|typeof|case|in|of|do|else|void|throw|await|yield))$/u;
const IDENT_CHAR = /[$\p{ID_Continue}]/u;

/** Index just past the `'…'` or `"…"` at `i`, or `i` when the quote there is text. */
function stringEnd(src: string, i: number): number {
  const before = src[i - 1] ?? '';
  if (IDENT_CHAR.test(before) && !WORD_BEFORE_STRING.test(src.slice(Math.max(0, i - 12), i)))
    return i;
  const quote = src[i];
  let j = i + 1;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: a backslash takes the next sign with it
  while (j < src.length && src[j] !== quote) {
    if (src[j] === '\n') return i;
    j += src[j] === '\\' ? 2 : 1;
  }
  return j < src.length ? j + 1 : i;
}

function regexEnd(src: string, i: number): number {
  if (!BEFORE_REGEX.test(src.slice(Math.max(0, i - 40), i).trimEnd())) return i;
  let inClass = false;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: a slash ends the pattern only outside `[…]`
  for (let j = i + 1; j < src.length; j += 1) {
    const c = src[j];
    if (c === '\n') return i;
    if (c === '\\') j += 1;
    else if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    else if (c === '/' && !inClass) return j + 1;
  }
  return i;
}

/** Index just past the template that starts at `i` (its `${…}` may hold templates again). */
function templateEnd(src: string, i: number): number {
  let j = i + 1;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `${…}`
  while (j < src.length && src[j] !== '`') {
    if (src[j] === '\\') j += 2;
    else if (src[j] === '$' && src[j + 1] === '{') j = expressionEnd(src, j + 2);
    else j += 1;
  }
  return Math.min(src.length, j + 1);
}

/** Index just past the `}` that closes the `${` whose code starts at `start`. */
function expressionEnd(src: string, start: number): number {
  let depth = 0;
  let i = start;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over strings, comments and templates
  while (i < src.length) {
    const end = tokenEnd(src, i);
    if (end !== i) {
      i = end;
      continue;
    }
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      if (depth === 0) return i + 1;
      depth -= 1;
    }
    i += 1;
  }
  return i;
}

function commentEnd(src: string, i: number): number {
  if (src[i + 1] === '/') {
    // `http://…` between JSX tags is no comment
    if (src[i - 1] === ':') return i;
    const end = src.indexOf('\n', i);
    return end === -1 ? src.length : end;
  }
  if (src[i + 1] !== '*') return i;
  const end = src.indexOf('*/', i + 2);
  return end === -1 ? src.length : end + 2;
}

/** Index just past the string, template, regular expression or comment at `i`, or `i` if none. */
function tokenEnd(src: string, i: number): number {
  const c = src[i];
  if (c === '"' || c === "'") return stringEnd(src, i);
  if (c === '`') return templateEnd(src, i);
  if (c !== '/') return i;
  const comment = commentEnd(src, i);
  return comment === i ? regexEnd(src, i) : comment;
}

/** As long as `text`, with its line breaks. */
const spaces = (text: string): string =>
  text.includes('\n')
    ? text
        .split('\n')
        .map((line) => ' '.repeat(line.length))
        .join('\n')
    : ' '.repeat(text.length);

const STARTS = /["'`/]/gu;

function build(src: string): string {
  const out: string[] = [];
  let last = 0;
  STARTS.lastIndex = 0;
  // oxlint-disable-next-line no-restricted-syntax -- each search starts where the token before it ended
  for (let m = STARTS.exec(src); m !== null; m = STARTS.exec(src)) {
    const i = m.index;
    const end = tokenEnd(src, i);
    if (end === i) continue;
    const comment = src[i] === '/' && (src[i + 1] === '/' || src[i + 1] === '*');
    out.push(
      src.slice(last, i),
      comment
        ? spaces(src.slice(i, end))
        : src[i] + spaces(src.slice(i + 1, end - 1)) + src[end - 1],
    );
    last = end;
    STARTS.lastIndex = end;
  }
  if (last === 0) return src;
  out.push(src.slice(last));
  return out.join('');
}

/**
 * Masks already made. A build reads each story file in several steps (index, sources, docs, search),
 * and each step asks about the file and the objects cut out of it many times. Bounded by length: the
 * dev server lives long, and a large catalog has thousands of files.
 */
const MAX_REMEMBERED = 4_000_000;
const masks = new Map<string, string>();
let remembered = 0;

/** The mask of `src`, remembered unless it is short. */
export function codeMask(src: string): string {
  const known = masks.get(src);
  if (known !== undefined) return known;
  const made = build(src);
  if (src.length < 200) return made;
  if (remembered + src.length > MAX_REMEMBERED) {
    masks.clear();
    remembered = 0;
  }
  masks.set(src, made);
  remembered += src.length;
  return made;
}

const STRING_TOKEN = /(?<q>["'`])[ \n]*\k<q>/gu;
const ESCAPE =
  /\\(?:u\{(?<point>[\da-f]+)\}|u(?<unit>[\da-f]{4})|x(?<byte>[\da-f]{2})|(?<other>\r\n|[\s\S]))/giu;
const NAMED: Record<string, string> = {
  n: '\n',
  t: '\t',
  r: '\r',
  b: '\b',
  f: '\f',
  v: '\v',
  0: '\0',
};

/** The text a string literal stands for, given what is between its quotes. */
export function unescape(inner: string): string {
  if (!inner.includes('\\')) return inner;
  let out = '';
  let last = 0;
  [...inner.matchAll(ESCAPE)].forEach((m) => {
    const { point, unit, byte, other = '' } = m.groups ?? {};
    const hex = point ?? unit ?? byte;
    const code = hex === undefined ? undefined : Number.parseInt(hex, 16);
    out += inner.slice(last, m.index);
    if (code !== undefined) out += code <= 0x10_ff_ff ? String.fromCodePoint(code) : '';
    // A backslash at the end of a line joins the two lines
    else if (other !== '\n' && other !== '\r\n') out += NAMED[other] ?? other;
    last = m.index + m[0].length;
  });
  return out + inner.slice(last);
}

/** The text of each string literal in `src`, in order. Templates with `${…}` are given as written. */
export function stringsIn(src: string): string[] {
  const mask = build(src);
  return [...mask.matchAll(STRING_TOKEN)].map((m) => {
    const inner = src.slice(m.index + 1, m.index + m[0].length - 1);
    return m.groups?.['q'] === '`' && inner.includes('${') ? inner : unescape(inner);
  });
}
