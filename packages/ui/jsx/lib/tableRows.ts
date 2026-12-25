/** How the rows of a table are sorted and filtered, for `DataTable` and for an app that does it itself. */
import { plain } from '../listNav';

/** What a cell is sorted and filtered by. A day is `2026-12-22`, with or without a time behind it. */
export type CellValue = string | number | null | undefined;

export type Sort = { column: string; direction: 'ascending' | 'descending' };

/**
 * What a column is narrowed to: text that has every word of `text`, one of `values`, a number from
 * `min` to `max`, or a day from `from` to `to` (`2026-12-22`). The ends count, and each may be left out.
 */
export type Filter =
  | { text: string }
  | { values: readonly string[] }
  | { min?: number | undefined; max?: number | undefined }
  | { from?: string | undefined; to?: string | undefined };

/** The filters by the id of their column. A row is shown when it passes all of them. */
export type Filters = Readonly<Record<string, Filter>>;

/** What `sortRows` and `filterRows` read of a column. */
export type ValueColumn<Row> = { id: string; value?: ((row: Row) => CellValue) | undefined };

const isEmpty = (value: CellValue): value is '' | null | undefined =>
  value === undefined || value === null || value === '' || Number.isNaN(value);

/** Whether a filter asks for anything: an empty one shows every row. */
export function isFiltering(filter: Filter | undefined): boolean {
  if (filter === undefined) return false;
  if ('text' in filter) return plain(filter.text) !== '';
  if ('values' in filter) return filter.values.length > 0;
  if ('min' in filter || 'max' in filter)
    return filter.min !== undefined || filter.max !== undefined;
  if ('from' in filter || 'to' in filter) return isDay(filter.from) || isDay(filter.to);
  return false;
}

const isDay = (day: string | undefined): day is string => day !== undefined && day !== '';

/** A text as a number, for a column of numbers that are kept as text. Not `''`, which is no number. */
function numberOf(value: CellValue): number | undefined {
  if (typeof value === 'number') return Number.isNaN(value) ? undefined : value;
  if (isEmpty(value) || value.trim() === '') return undefined;
  const number = Number(value);
  return Number.isNaN(number) ? undefined : number;
}

/** Whether a value passes a filter. An empty value passes only a filter that asks for nothing. */
export function passes(value: CellValue, filter: Filter): boolean {
  if (!isFiltering(filter)) return true;
  if (isEmpty(value)) return false;
  if ('text' in filter) {
    const text = plain(String(value));
    return plain(filter.text)
      .split(/\s+/u)
      .every((word) => text.includes(word));
  }
  if ('values' in filter) return filter.values.includes(String(value));
  if ('min' in filter || 'max' in filter) {
    const number = numberOf(value);
    const { min = -Infinity, max = Infinity } = filter;
    return number !== undefined && number >= min && number <= max;
  }
  const day = String(value).slice(0, 10);
  const from = 'from' in filter ? filter.from : undefined;
  const to = 'to' in filter ? filter.to : undefined;
  return (!isDay(from) || day >= from) && (!isDay(to) || day <= to);
}

/** The rows that pass every filter, in their order. A column without `value` filters nothing. */
export function filterRows<Row>(
  rows: readonly Row[],
  columns: readonly ValueColumn<Row>[],
  filters: Filters,
): readonly Row[] {
  const tests = columns.flatMap(({ id, value }) => {
    const filter = filters[id];
    return value !== undefined && filter !== undefined && isFiltering(filter)
      ? [(row: Row): boolean => passes(value(row), filter)]
      : [];
  });
  return tests.length === 0 ? rows : rows.filter((row) => tests.every((test) => test(row)));
}

/**
 * Compares two values as a reader expects: numbers by their amount, text in the order of the
 * language, with `file2` before `file10`. Numbers come before text.
 */
function comparer(locale: string | undefined): (a: CellValue, b: CellValue) => number {
  const collator = new Intl.Collator(locale, { numeric: true });
  return (a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (typeof a === 'number') return -1;
    if (typeof b === 'number') return 1;
    return collator.compare(a ?? '', b ?? '');
  };
}

/**
 * The rows in the order of a column. Rows that are equal keep the order they had, and rows without
 * a value come last in both directions. A column without `value` leaves the order as it is.
 */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly ValueColumn<Row>[],
  sort: Sort | null | undefined,
  locale?: string,
): readonly Row[] {
  const value = columns.find(({ id }) => id === sort?.column)?.value;
  if (sort === undefined || sort === null || value === undefined) return rows;
  const compare = comparer(locale);
  const turn = sort.direction === 'ascending' ? 1 : -1;
  const keyed = rows.map((row, index) => ({ row, index, key: value(row) }));
  keyed.sort((a, b) => {
    const [isA, isB] = [isEmpty(a.key), isEmpty(b.key)];
    if (isA || isB) return isA === isB ? a.index - b.index : Number(isA) - Number(isB);
    return turn * compare(a.key, b.key) || a.index - b.index;
  });
  return keyed.map(({ row }) => row);
}

/** The values of a column that are there to choose from, each once, in the order of the language. */
export function valuesOf<Row>(
  rows: readonly Row[],
  value: (row: Row) => CellValue,
  locale?: string,
): string[] {
  const all = new Set<string>();
  rows.forEach((row) => {
    const cell = value(row);
    if (!isEmpty(cell)) all.add(String(cell));
  });
  const compare = comparer(locale);
  return [...all].toSorted(compare);
}
