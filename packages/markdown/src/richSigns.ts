/** The signs of Markdown around and inside the words of a line: which to write, and which to keep from being read. */
import type { Mark } from './pm';

export const SPACE = /^\s$/u;
export const PUNCT = /^[\p{P}\p{S}]$/u;
const WORD = /^[\p{L}\p{N}]$/u;

/**
 * Signs that Markdown reads anywhere in a line. Inside a link (`isLinked`) an address is not made a
 * link of its own, so it is left as it is.
 */
export function escaped(text: string, isLinked = false): string {
  let out = '';
  // By letters, not by halves of one
  const chars = text.split(/(?:)/u);
  chars.forEach((char, at) => {
    const before = chars[at - 1];
    const after = chars[at + 1];
    const rest = (): string => chars.slice(at).join('');
    if ('\\`*[]<~'.includes(char)) out += `\\${char}`;
    else if (char === '_')
      out +=
        before !== undefined && after !== undefined && WORD.test(before) && WORD.test(after)
          ? '_'
          : String.raw`\_`;
    else if (char === '&')
      out += /^&(?:#\d|#[Xx][\dA-Fa-f]|[A-Za-z][\dA-Za-z]*;)/u.test(rest()) ? String.raw`\&` : '&';
    else if (isLinked) out += char === '\n' ? ' ' : char;
    else if (char === ':')
      out +=
        /(?:https?|ftp)$/iu.test(chars.slice(0, at).join('')) && rest().startsWith('://')
          ? String.raw`\:`
          : ':';
    else if (char === '.') out += /www$/iu.test(chars.slice(0, at).join('')) ? String.raw`\.` : '.';
    else if (char === '@')
      // `a@b.c` would be a link to a mail address
      out +=
        before !== undefined && !SPACE.test(before) && /^[\dA-Za-z]$/u.test(after ?? '')
          ? String.raw`\@`
          : '@';
    else if (char === '\n') out += ' ';
    else out += char;
  });
  return out;
}

/** Signs that Markdown reads only where a line begins, and spaces it would drop at the ends of one. */
export function lineSafe(text: string): string {
  let out = text
    .replace(/^(?<sign>[-+]|#{1,6})(?=\s|$)/u, String.raw`\$<sign>`)
    .replace(/^(?<sign>[-=])(?=[-=]*\s*$)/u, String.raw`\$<sign>`)
    // The line under the head of a table: `|---|`, `:-:`, `-|-`
    .replace(/^(?=[^-]*-)(?<sign>[-:|])(?=[-:|\s]*$)/u, String.raw`\$<sign>`)
    .replace(/^(?<digits>\d{1,9})(?<dot>[.)])(?=\s|$)/u, String.raw`$<digits>\$<dot>`)
    .replace(/^>/u, String.raw`\>`);
  out = out.replace(/^[\t ]/u, (space) => (space === ' ' ? '&#32;' : '&#9;'));
  out = out.replace(/[\t ]$/u, (space) => (space === ' ' ? '&#32;' : '&#9;'));
  return out;
}

export function code(text: string): string {
  const longest = Math.max(0, ...[...text.matchAll(/`+/gu)].map(([run]) => run.length));
  const fence = '`'.repeat(longest + 1);
  const padded =
    text.startsWith('`') || text.endsWith('`') || (/^ .* $/u.test(text) && text.trim() !== '');
  return padded ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

const ENTITY = /&(?=#\d|#[Xx][\dA-Fa-f]|[A-Za-z][\dA-Za-z]*;)/gu;

export function address(mark: Mark): string {
  const href = String(mark.attrs['href']).replaceAll(ENTITY, '&amp;');
  const title = String(mark.attrs['title'] ?? '').replaceAll(ENTITY, '&amp;');
  const plainHref = /^[^\s()<>\\]*$/u.test(href) && href !== '';
  const target = plainHref
    ? href
    : `<${href.replaceAll(/[<>\\]/gu, String.raw`\$&`).replaceAll('\n', '')}>`;
  return title === ''
    ? `(${target})`
    : `(${target} "${title.replaceAll(/["\\]/gu, String.raw`\$&`).replaceAll('\n', ' ')}")`;
}
