/** How much a QR code holds: the numbers of ISO/IEC 18004, for its 40 sizes and 4 levels. */

/** How much of the code may be dirty or covered: about 7, 15, 25 or 30 percent. */
export type QrLevel = 'L' | 'M' | 'Q' | 'H';

/** From the weakest to the strongest. */
export const LEVELS: readonly QrLevel[] = ['L', 'M', 'Q', 'H'];

/** The largest version: 177 cells on a side. */
export const LAST_VERSION = 40;

/** For each version: how many bytes in a block are there to correct the others. */
const CORRECTING: Record<QrLevel, readonly number[]> = {
  L: [
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30,
    26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  M: [
    10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  Q: [
    13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30,
    30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  H: [
    17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
};

/** For each version: into how many blocks the bytes are cut. */
const BLOCKS: Record<QrLevel, readonly number[]> = {
  L: [
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15,
    16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25,
    26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34,
    35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  H: [
    1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37,
    40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
};

export const sideOf = (version: number): number => version * 4 + 17;

/** Where the small squares sit that help a reader with a bent code: the same places down and across. */
export function alignmentPlaces(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  // The one size whose steps are not what the rule for the others gives
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const last = sideOf(version) - 7;
  return [6, ...Array.from({ length: count - 1 }, (_, i) => last - (count - 2 - i) * step)];
}

/** All bytes that fit beside the fixed marks. */
function bytesIn(version: number): number {
  const side = sideOf(version);
  const places = alignmentPlaces(version).length;
  // The three corners with their marks, the two dotted lines, and the 15 bits about the code (twice) with one cell
  let cells = side * side - 3 * 64 - 2 * (side - 16) - 31;
  // Where a small square sits on a dotted line, 5 of its cells are counted already
  if (places > 0) cells -= 25 * (places * places - 3) - 10 * (places - 2);
  if (version >= 7) cells -= 36;
  return Math.floor(cells / 8);
}

export type Room = {
  /** Bytes for the text. */
  data: number;
  /** All bytes, with those that correct. */
  all: number;
  blocks: number;
  /** Bytes in each block that correct the others. */
  correcting: number;
};

export function roomIn(version: number, level: QrLevel): Room {
  const blocks = BLOCKS[level][version - 1] ?? 1;
  const correcting = CORRECTING[level][version - 1] ?? 0;
  const all = bytesIn(version);
  return { all, blocks, correcting, data: all - blocks * correcting };
}
