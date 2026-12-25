/** The lines of a text, and the parts of a long one. */

/** So many lines are drawn together: a part that was never in sight is one plain text. */
export const PART = 100;

/** The lines of a text, whatever they end with. The end of the last line starts no new one. */
export function linesOf(text: string): string[] {
  const lines = text.replaceAll(/\r\n?/gu, '\n').split('\n');
  if (lines.length > 1 && lines.at(-1) === '') lines.pop();
  return lines;
}

/** One line, or the first and the last of several. */
export type LineRange = number | readonly [first: number, last: number];

export const isIn = (line: number, ranges: readonly LineRange[]): boolean =>
  ranges.some((range) =>
    typeof range === 'number' ? range === line : line >= range[0] && line <= range[1],
  );

/** How many characters the longest of the lines has. A loop: a file can have more lines than a call takes arguments. */
export function longestOf(lines: readonly string[]): number {
  let longest = 0;
  lines.forEach(({ length }) => {
    longest = Math.max(longest, length);
  });
  return longest;
}
