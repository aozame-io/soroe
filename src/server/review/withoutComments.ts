/**
 * The text of a docs page without its comments, for the changed lines that a catalog carries: a comment
 * is a note to those who write the page, and the catalog may be public.
 */

/** Code that the page shows keeps its comments. A fence that is never closed runs to the end. */
const FENCE =
  /^(?:[ \t>]|[-*+] |\d+[.)] )*(?<fence>`{3,}(?=[^`\n]*$)|~{3,})[\s\S]*?(?:^[ \t>]*\k<fence>[`~]*[ \t]*$|(?![\s\S]))/mu;
const INLINE = /(?<!`)(?<ticks>`+)(?!`)[^\n]*?(?<!`)\k<ticks>(?!`)/u;
/** `{/* … *\/}`, also with a value after the comment, and `<!-- … -->`. */
const MDX = /[ \t]*\{\s*\/\*[\s\S]*?(?:\*\/\s*\}|\*\/|(?![\s\S]))/u;
const HTML = /[ \t]*<!--[\s\S]*?(?:-->|(?![\s\S]))/u;

const TOKENS = new RegExp([FENCE, INLINE, MDX, HTML].map(({ source }) => source).join('|'), 'gmu');

/** Each line keeps its number: a comment leaves its line breaks. */
export function withoutComments(text: string): string {
  return text.replaceAll(TOKENS, (found: string) => {
    const start = found.trimStart();
    if (!start.startsWith('{') && !start.startsWith('<!--')) return found;
    const breaks = found.replaceAll(/[^\n]/gu, '');
    // `{/* a */ value}`: the braces belong to the value
    return start.startsWith('{') && !found.endsWith('}') ? `{${breaks}` : breaks;
  });
}
