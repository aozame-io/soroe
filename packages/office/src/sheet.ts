/** Reads one sheet of a workbook. The page stays alive meanwhile: a large one is read a piece at a time. */
import { pixels, type CellLook } from './cellStyles';
import { safeAddress, type Relation } from './parts';
import { areaOf, MOST_COLUMNS, MOST_ROWS, placeOf, type Merge } from './sheetPlaces';
import { rowsMeasured } from './sheetSizes';
import { spillsOf } from './sheetSpills';
import { apart, widthsOf, type Span } from './sheetTidy';
import { breather, numberOf, scanCalmly, type Attrs } from './xml';

type CellValue = number | string | boolean;

export type Cell = {
  /** Left out for a cell that only has a look. */
  value?: CellValue;
  /** An error such as `#N/A` is text, but stands in the middle. */
  isError?: boolean;
  look: number;
};

export type SheetData = {
  rows: number;
  columns: number;
  cell: (row: number, column: number) => Cell | undefined;
  /** The address behind a cell. */
  link: (row: number, column: number) => string | undefined;
  /** In CSS pixels. 0 for what is hidden. */
  width: (column: number) => number;
  height: (row: number) => number;
  merges: Merge[];
  frozen: { rows: number; columns: number };
  /** The file has the lines between the cells turned off. */
  isPlain: boolean;
  /** There are pictures or charts on it, which are not shown. */
  hasDrawing: boolean;
  /** It has more cells than are read: the rest is left out. */
  isCut: boolean;
};

/** More cells than this would take hundreds of megabytes in the page. */
export const MOST_CELLS = 500_000;
const MOST_MERGES = 20_000;
const MOST_LINKS = 50_000;
/** What Excel itself keeps of the text of a cell. */
const LONGEST = 32_767;
/** Rows and columns thinner than this, thousands of them in sight, would keep the page from moving. */
const THINNEST = 6;
/** How far cells with only a look reach past the last one with something in it. */
const MARGIN = 10;

/** Excel writes a character that XML cannot hold as `_x000D_`. */
export const plainText = (whole: string): string => {
  const text = whole.slice(0, LONGEST);
  return text.includes('_x')
    ? text.replaceAll(/_x([\da-f]{4})_/giu, (_, code: string) =>
        String.fromCodePoint(Number.parseInt(code, 16)),
      )
    : text;
};

/** A length in the file as whole CSS pixels. Nothing is thinner than `THINNEST` but what is hidden. */
const lengthOf = (length: number, most: number): number =>
  length <= 0 ? 0 : Math.min(Math.max(Math.round(length), THINNEST), most);

/** The seven pixels of a digit in Excel's own font, which the widths of columns are counted in. */
const DIGIT = 7;

type Reading = {
  shared: readonly string[];
  looks: readonly CellLook[];
  relations: ReadonlyMap<string, Relation>;
  signal?: AbortSignal | undefined;
};

/** What of a cell is being read. */
type Open = {
  row: number;
  column: number;
  type: string;
  look: number;
  value: string;
  formula: string;
};

function valueOf(open: Open, shared: readonly string[]): Pick<Cell, 'value' | 'isError'> {
  const { type, value, formula } = open;
  // A formula that was never calculated: some tools write only the formula
  if (value === '') return formula === '' ? {} : { value: `=${formula}` };
  if (type === 's') return { value: shared[Number(value)] ?? '' };
  if (type === 'b') return { value: value === '1' || value === 'true' };
  if (type === 'e') return { value, isError: true };
  if (type === 'str' || type === 'inlineStr') return { value: plainText(value) };
  if (type === 'd') return { value };
  return { value: numberOf(value) ?? value };
}

/** Whether a sheet has such a place. The rows of a file can carry any number. */
const isPlace = ({ row, column }: { row: number; column: number }): boolean =>
  row >= 0 && row < MOST_ROWS && column < MOST_COLUMNS;

export async function readSheet(xml: string, about: Reading): Promise<SheetData> {
  const { shared, looks, relations, signal } = about;
  const rows = new Map<number, Map<number, Cell>>();
  const heights = new Map<number, number>();
  const spans: Span[] = [];
  const merges: Merge[] = [];
  const links = new Map<string, string>();
  const frozen = { rows: 0, columns: 0 };
  let [plainWidth, plainHeight] = [64, 20];
  let [isPlain, hasDrawing, isCut] = [false, false, false];
  let count = 0;
  let last = { row: -1, column: -1 };
  /** How far the cells with something in them reach, and those with only a look. */
  const [filled, dressed] = [
    { rows: 0, columns: 0 },
    { rows: 0, columns: 0 },
  ];
  let open: Open | undefined;
  /** The element whose text is being read. */
  let into: 'value' | 'formula' | undefined;
  let phonetic = 0;

  const keep = (cell: Open): void => {
    const found = valueOf(cell, shared);
    const look = looks[cell.look];
    const isDressed = look?.fill !== undefined || Object.keys(look?.lines ?? {}).length > 0;
    if (found.value === undefined && !isDressed) return;
    count += 1;
    if (count > MOST_CELLS) {
      isCut = true;
      return;
    }
    const reach = found.value === undefined ? dressed : filled;
    reach.rows = Math.max(reach.rows, cell.row + 1);
    reach.columns = Math.max(reach.columns, cell.column + 1);
    let row = rows.get(cell.row);
    if (row === undefined) {
      row = new Map();
      rows.set(cell.row, row);
    }
    row.set(cell.column, { ...found, look: cell.look });
  };

  const openRow = (attrs: Attrs): void => {
    const named = numberOf(attrs['r']);
    const row = named !== undefined && Number.isInteger(named) ? named - 1 : last.row + 1;
    last = { row, column: -1 };
    const height = numberOf(attrs['ht']);
    if (attrs['hidden'] === '1' || attrs['hidden'] === 'true') heights.set(row, 0);
    else if (height !== undefined) heights.set(row, lengthOf(pixels(height), 600));
  };
  const openColumns = (attrs: Attrs): void => {
    const [from, to] = [numberOf(attrs['min']) ?? 1, numberOf(attrs['max']) ?? 1];
    const width = numberOf(attrs['width']);
    const isHidden = attrs['hidden'] === '1' || attrs['hidden'] === 'true';
    if ((!isHidden && width === undefined) || spans.length >= MOST_COLUMNS) return;
    spans.push({
      from: from - 1,
      to: to - 1,
      width: isHidden ? 0 : lengthOf((width ?? 0) * DIGIT, 1800),
    });
  };
  const onOpen: Readonly<Record<string, (attrs: Attrs) => void>> = {
    sheetView(attrs) {
      isPlain = attrs['showGridLines'] === '0' || attrs['showGridLines'] === 'false';
    },
    pane(attrs) {
      if (!(attrs['state'] ?? '').startsWith('frozen')) return;
      frozen.rows = Math.min(numberOf(attrs['ySplit']) ?? 0, 100);
      frozen.columns = Math.min(numberOf(attrs['xSplit']) ?? 0, 100);
    },
    sheetFormatPr(attrs) {
      const width = numberOf(attrs['defaultColWidth']);
      if (width !== undefined) plainWidth = Math.max(lengthOf(width * DIGIT, 1800), THINNEST);
      const height = numberOf(attrs['defaultRowHeight']);
      if (height !== undefined) plainHeight = Math.max(lengthOf(pixels(height), 600), THINNEST);
    },
    col: openColumns,
    row: openRow,
    c(attrs) {
      const place = placeOf(attrs['r'] ?? '') ?? { row: last.row, column: last.column + 1 };
      last = place;
      if (!isPlace(place)) return;
      const look = numberOf(attrs['s']) ?? 0;
      open = { ...place, type: attrs['t'] ?? 'n', look, value: '', formula: '' };
    },
    v() {
      into = 'value';
    },
    t() {
      if (phonetic === 0) into = 'value';
    },
    f() {
      into = 'formula';
    },
    // How to read the characters of a Japanese text, which is no part of it
    rPh() {
      phonetic += 1;
    },
    mergeCell(attrs) {
      const area = areaOf(attrs['ref']);
      if (area === undefined || merges.length >= MOST_MERGES) return;
      merges.push(area);
    },
    hyperlink(attrs) {
      const area = areaOf(attrs['ref']);
      const address = safeAddress(relations.get(attrs['id'] ?? '')?.address);
      if (area !== undefined && address !== undefined && links.size < MOST_LINKS)
        links.set(`${area.row} ${area.column}`, address);
    },
    drawing() {
      hasDrawing = true;
    },
  };

  await scanCalmly(
    xml,
    {
      open(name, attrs) {
        if (Object.hasOwn(onOpen, name)) onOpen[name]?.(attrs);
      },
      close(name) {
        if (name === 'v' || name === 't' || name === 'f') into = undefined;
        if (name === 'rPh') phonetic -= 1;
        if (name === 'c' && open !== undefined) {
          keep(open);
          open = undefined;
        }
      },
      text(text) {
        if (open !== undefined && into !== undefined) open[into] += text;
      },
    },
    signal,
  );

  const widths = widthsOf(spans);
  const width = (column: number): number => widths.get(column) ?? plainWidth;
  // A merged title can be wider than the table under it
  merges.forEach(({ row, column, columns }) => {
    if (rows.get(row)?.get(column)?.value !== undefined)
      filled.columns = Math.max(
        filled.columns,
        Math.min(column + columns, filled.columns + MARGIN),
      );
  });
  const size = {
    rows: Math.max(filled.rows, Math.min(dressed.rows, filled.rows + MARGIN)),
    columns: Math.max(filled.columns, Math.min(dressed.columns, filled.columns + MARGIN)),
  };
  const breathe = breather(signal);
  const textRows = rowsMeasured();
  const merged = new Set(merges.map(({ row, column }) => `${row} ${column}`));
  // oxlint-disable-next-line no-restricted-syntax -- lets the page draw between two rows
  for (const [at, row] of rows) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    if (breathe.isDue()) await breathe.pause();
    if (heights.has(at)) continue;
    // A row without a height is as high as its text needs, which Excel works out when it opens the file
    let height = plainHeight;
    row.forEach(({ value, look }, column) => {
      if (value !== undefined && !merged.has(`${at} ${column}`))
        height = Math.max(height, textRows(String(value), width(column), looks[look]));
    });
    heights.set(at, height);
  }
  const kept = apart(
    merges.filter(({ row, column }) => row < size.rows && column < size.columns),
    size,
  );
  return {
    ...size,
    cell: (row, column) => rows.get(row)?.get(column),
    link: (row, column) => links.get(`${row} ${column}`),
    width,
    height: (row) => heights.get(row) ?? plainHeight,
    merges: [...kept, ...spillsOf(rows, kept, { looks, width, columns: size.columns })],
    frozen: {
      rows: Math.min(frozen.rows, Math.max(0, size.rows - 1)),
      columns: Math.min(frozen.columns, Math.max(0, size.columns - 1)),
    },
    isPlain,
    hasDrawing,
    isCut,
  };
}
