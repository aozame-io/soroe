/** How much room a text takes in a cell, guessed from its characters: measuring thousands would be slow. */
import type { CellLook } from './cellStyles';

/** The size of the text of a cell that names none: 11 points. */
const PLAIN_SIZE = 44 / 3;

/** Letters of Japanese, Chinese and Korean, and full-width signs: as wide as they are high. */
const WIDE = /[\u1100-\u11FF\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFF00-\uFF60\uFFE0-\uFFE6]/u;

export function textWidth(text: string, look: CellLook | undefined): number {
  let units = 0;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every letter of the cells that are measured
  for (const character of text) units += WIDE.test(character) ? 1 : 0.55;
  return units * (look?.size ?? PLAIN_SIZE) * (look?.bold === true ? 1.06 : 1);
}

/** The height that a text needs in a cell of this width, as CSS pixels. */
export function textRows(text: string, width: number, look: CellLook | undefined): number {
  const line = (look?.size ?? PLAIN_SIZE) * 1.3;
  if (look?.wrap !== true) return Math.round(line);
  const room = Math.max(width - 8, 20);
  let lines = 0;
  text
    .slice(0, 5000)
    .split('\n')
    .forEach((part) => {
      lines += Math.max(1, Math.ceil(textWidth(part, look) / room));
    });
  // Excel makes no row higher than 409 points
  return Math.min(Math.round(lines * line), 545);
}

/** `textRows` that measures a long text once for each width and look: a file can have one in every cell. */
export function rowsMeasured(): typeof textRows {
  const known = new Map<string, Map<string, number>>();
  return (text, width, look) => {
    if (look?.wrap !== true || text.length < 50) return textRows(text, width, look);
    const key = `${width} ${look.size ?? ''} ${look.bold}`;
    const own = known.get(text) ?? new Map<string, number>();
    known.set(text, own);
    const height = own.get(key) ?? textRows(text, width, look);
    own.set(key, height);
    return height;
  };
}
