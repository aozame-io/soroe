/** Codes as drawings: what the components show, and what is saved as a file. */
import {
  barsOf,
  barcodeError,
  fullValue,
  type BarcodeKind,
  type NoCodeReason,
} from './barcodeBars';
import { qrCells } from './qrCells';
import { LEVELS, type QrLevel } from './qrSizes';

type Label = {
  text: string;
  /** Where the middle of the text is, or of each of its characters. */
  x: readonly number[];
  y: number;
  size: number;
};

export type CodeDrawing = {
  /** In the units of the path. */
  box: { width: number; height: number };
  /** In pixels. */
  width: number;
  height: number;
  /** Everything dark. One path, so that no light line shows between two cells that touch. */
  path: string;
  labels: readonly Label[];
};

/** Black on white in every theme: readers look for dark on light, and need the contrast. */
export const DARK = '#000';
export const LIGHT = '#fff';
const CODE_FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export type QrCodeOptions = {
  /** How much of it may be dirty or covered: about 7, 15, 25 or 30 percent. It becomes stronger by itself where that costs no space. */
  level?: QrLevel | undefined;
  /** The light edge, in cells. Readers need the 4 it has: less only where the page around it is white too. */
  margin?: number | undefined;
  /** In pixels, with the edge. */
  width?: number | undefined;
};

export type BarcodeOptions = {
  /** What it is for decides it: `ean_13` (JAN) and `upc_a` for products, `itf` for boxes, `codabar` (NW-7) for parcels and libraries, `code_128` for any ASCII text. */
  kind?: BarcodeKind | undefined;
  /** How wide the narrowest bar is, in pixels. */
  barWidth?: number | undefined;
  /** How high the bars are, in pixels. */
  height?: number | undefined;
  /** Whether the value stands below in letters, for people, and for when the code cannot be read. */
  showValue?: boolean | undefined;
};

/** Why there can be no QR code of the text. `undefined` when there can. */
export function qrCodeError(value: string, level: QrLevel = 'M'): NoCodeReason | undefined {
  if (value === '') return 'empty';
  return qrCells(value, level) === undefined ? 'tooLong' : undefined;
}

const box = (x: number, y: number, width: number, height: number): string =>
  `M${String(x)} ${String(y)}h${String(width)}v${String(height)}h${String(-width)}z`;

/** Each run of dark units in a row of `1` and `0`. */
const runsIn = (row: string): { start: number; length: number }[] =>
  Array.from(row.matchAll(/1+/gu), ({ index, 0: run }) => ({ start: index, length: run.length }));

/** The code, or why there is none. */
export function drawQr(
  value: string,
  { level = 'M', margin = 4, width = 160 }: QrCodeOptions,
): CodeDrawing | NoCodeReason {
  if (value === '') return 'empty';
  const code = qrCells(value, LEVELS.includes(level) ? level : 'M');
  if (code === undefined) return 'tooLong';
  const { side, cells } = code;
  const rows = Array.from({ length: side }, (_, y) =>
    runsIn(cells.subarray(y * side, (y + 1) * side).join(''))
      .map(({ start, length }) => box(start + margin, y + margin, length, 1))
      .join(''),
  );
  const all = side + margin * 2;
  return {
    box: { width: all, height: all },
    width,
    height: width,
    path: rows.join(''),
    labels: [],
  };
}

/** The light space beside the bars, in units: without it a reader does not see where they start. */
const QUIET: Partial<Record<BarcodeKind, readonly [left: number, right: number]>> = {
  ean_13: [11, 7],
  ean_8: [7, 7],
  upc_a: [9, 9],
};
/** Above and below, in units. */
const EDGE = 4;

/** Where the long bars of a product code are: the digits stand between them. */
const LONG: Partial<Record<BarcodeKind, readonly (readonly [from: number, to: number])[]>> = {
  ean_13: [
    [0, 3],
    [45, 50],
    [92, 95],
  ],
  ean_8: [
    [0, 3],
    [31, 36],
    [64, 67],
  ],
  // The first and the last digit have long bars too: they stand outside
  upc_a: [
    [0, 10],
    [45, 50],
    [85, 95],
  ],
};

const middles = (from: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => from + 3.5 + i * 7);

/** The middle of each digit of a product code, in units from the first bar. */
function digitPlaces(kind: BarcodeKind): number[] {
  if (kind === 'ean_13') return [-6, ...middles(3, 6), ...middles(50, 6)];
  if (kind === 'ean_8') return [...middles(3, 4), ...middles(36, 4)];
  return [-5, ...middles(10, 5), ...middles(50, 5), 100];
}

/** The code, or why there is none. */
export function drawBarcode(
  value: string,
  { kind = 'code_128', barWidth = 2, height = 64, showValue = true }: BarcodeOptions,
): CodeDrawing | NoCodeReason {
  const error = barcodeError(value, kind);
  if (error !== undefined) return error;
  const text = fullValue(value, kind);
  const bars = barsOf(value, kind);
  const [left, right] = QUIET[kind] ?? [10, 10];
  const long = LONG[kind];
  const edge = EDGE * barWidth;
  // Ten units, so that a digit is a little narrower than its seven units of bars
  const size = long === undefined ? Math.max(12, barWidth * 7) : barWidth * 10;
  const path = runsIn(bars).map(({ start, length }) => {
    const isLong = showValue && long?.some(([from, to]) => start >= from && start < to) === true;
    const tall = height + (isLong ? size / 2 : 0);
    return box((left + start) * barWidth, edge, length * barWidth, tall);
  });
  const middle = (left + bars.length / 2) * barWidth;
  const label: Label = {
    // A control character has no letter
    // oxlint-disable-next-line eslint/no-control-regex -- it is looked for here
    text: text.replaceAll(/[\0-\u001F\u007F]/gu, ' '),
    x: long === undefined ? [middle] : digitPlaces(kind).map((at) => (left + at) * barWidth),
    y: edge + height + size,
    size,
  };
  const all = {
    width: (left + bars.length + right) * barWidth,
    height: edge * 2 + height + (showValue ? size : 0),
  };
  return { box: all, ...all, path: path.join(''), labels: showValue ? [label] : [] };
}

const escaped = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The drawing as an SVG file. */
function svgOf({ box: all, width, height, path, labels }: CodeDrawing): string {
  const texts = labels.map(
    ({ text, x, y, size }) =>
      `<text x="${x.join(' ')}" y="${String(y)}" font-size="${String(size)}" font-family="${CODE_FONT}" text-anchor="middle" direction="ltr" xml:space="preserve" fill="${DARK}">${escaped(text)}</text>`,
  );
  const size = `width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(all.width)} ${String(all.height)}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size}><path fill="${LIGHT}" d="${box(0, 0, all.width, all.height)}"/><path fill="${DARK}" d="${path}"/>${texts.join('')}</svg>`;
}

function drawn(drawing: CodeDrawing | NoCodeReason): string {
  if (typeof drawing === 'string')
    throw new RangeError(`There is no code for this value: ${drawing}`);
  return svgOf(drawing);
}

/** A QR code as the text of an SVG file. It runs on a server too. Throws where `qrCodeError` gives a reason. */
export const qrCodeSvg = (value: string, options: QrCodeOptions = {}): string =>
  drawn(drawQr(value, options));

/** A barcode as the text of an SVG file. It runs on a server too. Throws where `barcodeError` gives a reason. */
export const barcodeSvg = (value: string, options: BarcodeOptions = {}): string =>
  drawn(drawBarcode(value, options));
