/** Reads a table that is kept as text: with commas, tabs or semicolons between its cells (CSV, TSV). */

export type CsvTable = {
  /** What is between the cells. */
  separator: string;
  /** The cells of each row, the head of the table among them. Rows may differ in length. */
  rows: string[][];
};

const SEPARATORS = [',', '\t', ';', '|'];
/** How much of the text tells the separator: some rows are enough, and a file may be large. */
const SAMPLE = 64 * 1024;
const SAMPLE_ROWS = 50;

/** Where a cell without quotes ends: at a separator, at the end of the line or of the text. */
function endOfCell(text: string, from: number, separator: number): number {
  let at = from;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every letter of the file
  for (; at < text.length; at += 1) {
    const code = text.codePointAt(at);
    if (code === separator || code === 10 || code === 13) break;
  }
  return at;
}

/**
 * The rows, as RFC 4180 writes them: in quotes a cell may hold separators, line breaks and doubled
 * quotes. What the RFC does not allow is read as well as it can be: text behind a closing quote stays
 * in the cell, and a quote that is never closed goes on to the end. Empty lines are no rows.
 */
function rowsIn(text: string, separator: string, most = Infinity): string[][] {
  const rows: string[][] = [];
  const between = separator.codePointAt(0) ?? 44;
  let row: string[] = [];
  let at = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a cell begins where the one before ended
  while (at < text.length && rows.length < most) {
    let cell = '';
    if (row.length === 0 && (text[at] === '\n' || text[at] === '\r')) {
      at += 1;
      continue;
    }
    if (text[at] === '"') {
      at += 1;
      // oxlint-disable-next-line no-restricted-syntax -- goes from quote to quote until one is not doubled
      for (;;) {
        const quote = text.indexOf('"', at);
        cell += text.slice(at, quote === -1 ? undefined : quote);
        at = quote === -1 ? text.length : quote + 1;
        if (quote === -1 || text[at] !== '"') break;
        cell += '"';
        at += 1;
      }
    }
    const end = endOfCell(text, at, between);
    row.push(cell + text.slice(at, end));
    at = end + 1;
    if (text[end] === separator) {
      // Nothing comes after it: the last cell is empty
      if (at === text.length) row.push('');
      else continue;
    }
    rows.push(row);
    row = [];
  }
  return rows;
}

/** The separator that cuts the first rows into the same number of cells, the most cells if several do. */
function separatorOf(text: string): string {
  const sample = text.slice(0, SAMPLE);
  let best = { separator: ',', score: 0 };
  SEPARATORS.forEach((separator) => {
    const rows = rowsIn(sample, separator, SAMPLE_ROWS);
    // The sample may end in the middle of a row
    if (rows.length > 1 && rows.length < SAMPLE_ROWS && sample.length < text.length) rows.pop();
    const width = rows[0]?.length ?? 0;
    if (width < 2) return;
    const same = rows.filter(({ length }) => length === width).length / rows.length;
    const score = same + Math.min(width, 100) / 1000;
    if (score > best.score) best = { separator, score };
  });
  return best.separator;
}

/** The cells of a CSV or TSV text. Left out, the separator is told from the first rows. */
export function parseCsv(text: string, separator?: string): CsvTable {
  let body = text.startsWith('\uFEFF') ? text.slice(1) : text;
  // Excel writes and reads a first line that names the separator
  const named = /^sep=(?<sign>.)(?:\r\n?|\n|$)/u.exec(body);
  if (named !== null) body = body.slice(named[0].length);
  const between = separator ?? named?.groups?.['sign'] ?? separatorOf(body);
  return { separator: between, rows: rowsIn(body, between) };
}

const NUMBER = /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?$/iu;
/** `007` and `090-1234` are names, and a number with more digits than this loses the last ones. */
const NAME = /^[+-]?0\d|\d{16}/u;

/** The number that a cell holds: `1,200.5` is 1200.5. Undefined for a text, and for a code such as `007`. */
export function numberIn(cell: string): number | undefined {
  const text = cell.trim();
  return NUMBER.test(text) && !NAME.test(text) ? Number(text.replaceAll(',', '')) : undefined;
}
