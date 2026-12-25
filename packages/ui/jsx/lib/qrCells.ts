/** Where the bytes of a QR code go: its cells, dark or light (ISO/IEC 18004). */
import { qrBytes, type QrBytes } from './qrBytes';
import { alignmentPlaces, sideOf, type QrLevel } from './qrSizes';

/** The cells of a code, row by row: 1 is dark. */
export type QrCells = { side: number; cells: Uint8Array };

/** What is drawn on: the cells, and which of them are marks that the text may not touch. */
type Sheet = QrCells & { fixed: Uint8Array };

const isDark = ({ side, cells }: QrCells, x: number, y: number): boolean =>
  cells[y * side + x] === 1;

function mark(sheet: Sheet, x: number, y: number, dark: boolean): void {
  const { side, cells, fixed } = sheet;
  if (x < 0 || y < 0 || x >= side || y >= side) return;
  cells[y * side + x] = dark ? 1 : 0;
  fixed[y * side + x] = 1;
}

/** Squares inside each other around a middle. `rings` says which are dark, from the inside out. */
function squares(sheet: Sheet, x: number, y: number, rings: readonly boolean[]): void {
  const reach = rings.length - 1;
  const steps = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach);
  steps.forEach((dy) => {
    steps.forEach((dx) => {
      mark(sheet, x + dx, y + dy, rings[Math.max(Math.abs(dx), Math.abs(dy))] === true);
    });
  });
}

/** Which bits of a value are set, the lowest first. */
const bitsOf = (value: number, length: number): boolean[] =>
  Array.from({ length }, (_, i) => ((value >> i) & 1) === 1);

/** The value with the rest of its division behind it, by which a reader corrects it. */
function withRest(value: number, divisor: number, restBits: number): number {
  let rest = value << restBits;
  // oxlint-disable-next-line no-restricted-syntax -- a long division: what is left decides which bit is next
  for (let bit = 31 - Math.clz32(rest); bit >= restBits; bit = 31 - Math.clz32(rest)) {
    rest ^= divisor << (bit - restBits);
  }
  return (value << restBits) | rest;
}

const LEVEL_BITS: Record<QrLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

/** The level and the pattern, twice, around the large squares. */
function markFormat(sheet: Sheet, level: QrLevel, pattern: number): void {
  const { side } = sheet;
  const bits = withRest(LEVEL_BITS[level] * 8 + pattern, 0x5_37, 10) ^ 0x54_12;
  bitsOf(bits, 15).forEach((dark, i) => {
    // Down the column and along the row beside the first square, past the dotted lines
    if (i < 8) mark(sheet, 8, i < 6 ? i : i + 1, dark);
    else mark(sheet, i === 8 ? 7 : 14 - i, 8, dark);
    if (i < 8) mark(sheet, side - 1 - i, 8, dark);
    else mark(sheet, 8, side - 15 + i, dark);
  });
  mark(sheet, 8, side - 8, true);
}

function markVersion(sheet: Sheet, version: number): void {
  if (version < 7) return;
  const bits = withRest(version, 0x1f_25, 12);
  bitsOf(bits, 18).forEach((dark, i) => {
    const across = sheet.side - 11 + (i % 3);
    const down = Math.floor(i / 3);
    mark(sheet, across, down, dark);
    mark(sheet, down, across, dark);
  });
}

function blankSheet({ version, level }: QrBytes): Sheet {
  const side = sideOf(version);
  const sheet = { side, cells: new Uint8Array(side * side), fixed: new Uint8Array(side * side) };
  Array.from({ length: side }, (_, i) => i).forEach((i) => {
    mark(sheet, 6, i, i % 2 === 0);
    mark(sheet, i, 6, i % 2 === 0);
  });
  const places = alignmentPlaces(version);
  const last = side - 7;
  places.forEach((y) => {
    places.forEach((x) => {
      const isCorner = (x === 6 && y === 6) || (x === 6 && y === last) || (x === last && y === 6);
      if (!isCorner) squares(sheet, x, y, [true, false, true]);
    });
  });
  const large = [true, true, false, true, false];
  squares(sheet, 3, 3, large);
  squares(sheet, side - 4, 3, large);
  squares(sheet, 3, side - 4, large);
  // Keeps the place: which pattern it is comes later
  markFormat(sheet, level, 0);
  markVersion(sheet, version);
  return sheet;
}

/** Two columns at a time, from the right, up and down in turn, past everything that is fixed. */
function fill({ side, cells, fixed }: Sheet, bytes: Uint8Array): void {
  const down = Array.from({ length: side }, (_, i) => i);
  const up = down.toReversed();
  // The dotted column (6) is no part of a pair, so left of it the right halves are the odd ones
  const rights = up.filter((x) => (x > 6 ? x % 2 === 0 : x % 2 === 1));
  rights
    .flatMap((right, pair) =>
      (pair % 2 === 0 ? up : down).flatMap((y) => [y * side + right, y * side + right - 1]),
    )
    .filter((cell) => fixed[cell] !== 1)
    .forEach((cell, at) => {
      cells[cell] = ((bytes[at >> 3] ?? 0) >> (7 - (at & 7))) & 1;
    });
}

/** Which cells a pattern turns over, so that no large area is all dark or all light. */
const PATTERNS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function turned(sheet: Sheet, level: QrLevel, pattern: number): Sheet {
  const { side, fixed } = sheet;
  const cells = sheet.cells.map((cell, i) => {
    const isTurned = PATTERNS[pattern]?.(i % side, Math.floor(i / side)) === true;
    return fixed[i] !== 1 && isTurned ? 1 - cell : cell;
  });
  const next = { side, cells, fixed };
  markFormat(next, level, pattern);
  return next;
}

/** What looks like a large square to a reader: 1:1:3:1:1 with four light cells on one side. */
const FALSE_SQUARES = new Set([0b101_1101_0000, 0b000_0101_1101]);

/** How bad one row or column is to read: long runs of one color, and what looks like a large square. */
function linePenalty(line: readonly boolean[]): number {
  let penalty = 0;
  let run = 0;
  let window = 0;
  line.forEach((dark, i) => {
    run = dark === line[i - 1] ? run + 1 : 1;
    if (run === 5) penalty += 3;
    else if (run > 5) penalty += 1;
    window = ((window << 1) | (dark ? 1 : 0)) & 0x7_ff;
    if (i >= 10 && FALSE_SQUARES.has(window)) penalty += 40;
  });
  return penalty;
}

/** How hard the code is to read, as the standard counts it. */
function penaltyOf(sheet: QrCells): number {
  const { side, cells } = sheet;
  const all = Array.from({ length: side }, (_, i) => i);
  let penalty = 0;
  all.forEach((i) => {
    penalty += linePenalty(all.map((j) => isDark(sheet, j, i)));
    penalty += linePenalty(all.map((j) => isDark(sheet, i, j)));
  });
  // oxlint-disable-next-line no-restricted-syntax -- runs for every cell, once for each of the eight patterns
  for (let y = 1; y < side; y += 1) {
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let x = 1; x < side; x += 1) {
      const sum =
        (cells[y * side + x] ?? 0) +
        (cells[y * side + x - 1] ?? 0) +
        (cells[(y - 1) * side + x] ?? 0) +
        (cells[(y - 1) * side + x - 1] ?? 0);
      if (sum === 0 || sum === 4) penalty += 3;
    }
  }
  const dark = cells.reduce((sum, cell) => sum + cell, 0);
  // 10 for each 5 percent away from half
  return penalty + Math.floor(Math.abs(dark * 20 - cells.length * 10) / cells.length) * 10;
}

/** The code with the text in it. `undefined`: the text is too long. */
export function qrCells(text: string, level: QrLevel): QrCells | undefined {
  const written = qrBytes(text, level);
  if (written === undefined) return undefined;
  const sheet = blankSheet(written);
  fill(sheet, written.bytes);
  let best: { penalty: number; sheet: Sheet } | undefined;
  [...PATTERNS.keys()].forEach((pattern) => {
    const tried = turned(sheet, written.level, pattern);
    const penalty = penaltyOf(tried);
    if (best === undefined || penalty < best.penalty) best = { penalty, sheet: tried };
  });
  const { side, cells } = best?.sheet ?? sheet;
  return { side, cells };
}
