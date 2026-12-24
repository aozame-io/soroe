/** What the charts are given, and what they make of it before drawing. */
import { scaleOf, type Scale } from './scale';

/** One place on the horizontal axis: its name and its numbers, under keys of your choice. */
export type ChartRow = Readonly<Record<string, unknown>>;

/**
 * A color for a series: one of the eight chart colors by its number, or any CSS color, for both themes
 * or one for each.
 */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | string | { light: string; dark: string };

export type ChartSeries = {
  /** The key of its numbers in each row of `data`. */
  key: string;
  /** Its name, for the legend, the hover and the table. */
  label: string;
  /** Left out, the series take the chart colors in order: the first is 1, the second 2. */
  color?: ChartColor;
  /** In a line chart, a broken line: for what is not measured now, such as last month or a forecast. */
  dashed?: boolean;
};

/** A number that matters, as a line across the plot. */
export type ChartMark = {
  value: number;
  /** What it is, written on the line: `Goal`. */
  label: string;
  /** Left out, the color of the text. */
  color?: ChartColor;
};

/** The marks that have a number. */
export const knownMarks = (marks: readonly ChartMark[] = []): ChartMark[] =>
  marks.filter(({ value }) => Number.isFinite(value));

/** One thing with one number, for the charts without an axis. */
export type ChartItem = {
  /** Its name. */
  label: string;
  value: number;
  /** One of the eight chart colors by its number, or any CSS color. */
  color?: ChartColor;
};

/** How the numbers are written: options of `Intl.NumberFormat`, or your own function. */
export type ChartFormat = Intl.NumberFormatOptions | ((value: number) => string);

/** The chart colors there are. A ninth series starts again at the first: put the small ones together. */
const COLORS = 8;

export function colorOf(color: ChartColor | undefined, index: number): string {
  if (color === undefined) return `var(--soroe-chart-${(index % COLORS) + 1})`;
  if (typeof color === 'number') return `var(--soroe-chart-${color})`;
  return typeof color === 'string' ? color : `light-dark(${color.light}, ${color.dark})`;
}

/** The number of a series in a row. Anything that is not a finite number is a gap. */
export function valueOf(row: ChartRow, key: string): number | null {
  const value = row[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** The name of a row, as text. */
export function nameOf(row: ChartRow, key: string): string {
  const value = row[key];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

/** The numbers of each row, in the order of the series. */
export const valuesOf = (
  data: readonly ChartRow[],
  series: readonly ChartSeries[],
): (number | null)[][] => data.map((row) => series.map(({ key }) => valueOf(row, key)));

/** Where a part of a stack starts and ends, on the value axis. */
export type Part = { from: number; to: number };

/**
 * A row as one stack: what is above zero goes up in the order of the series, what is below goes down.
 * A gap has no part.
 */
export function stackOf(values: readonly (number | null)[]): (Part | null)[] {
  let [up, down] = [0, 0];
  return values.map((value) => {
    if (value === null) return null;
    const from = value < 0 ? down : up;
    const to = from + value;
    if (value < 0) down = to;
    else up = to;
    return { from, to };
  });
}

/** Each number as a bar of its own, from zero. */
export const fromZero = (values: readonly (number | null)[]): (Part | null)[] =>
  values.map((to) => (to === null ? null : { from: 0, to }));

type Ends = {
  min?: number | undefined;
  max?: number | undefined;
  marks?: readonly ChartMark[] | undefined;
};

/** The axis for these parts. It has zero on it unless `min` or `max` say otherwise. */
export function axisOf(rows: readonly (readonly (Part | null)[])[], ends: Ends = {}): Scale {
  const all = [
    ...rows.flat().flatMap((part) => (part === null ? [] : [part.from, part.to])),
    ...(ends.marks ?? []).map(({ value }) => value).filter((value) => Number.isFinite(value)),
  ];
  const low = ends.min ?? Math.min(0, ...all);
  const high = ends.max ?? Math.max(0, ...all);
  return scaleOf(low, Math.max(low, high));
}

/** A function that writes numbers in the way of `locale`. A function of your own is used as it is. */
export function writerOf(
  locale: string,
  format: ChartFormat | undefined,
): (value: number) => string {
  if (typeof format === 'function') return format;
  const numbers = new Intl.NumberFormat(locale, format);
  return (value) => numbers.format(value);
}

/**
 * The same for the numbers along the axis: short (`20K`) once the axis reaches ten thousand, unless
 * the format says how itself.
 */
export function axisWriterOf(
  locale: string,
  format: ChartFormat | undefined,
  scale: Scale,
): (value: number) => string {
  const isLong = Math.max(Math.abs(scale.min), Math.abs(scale.max)) >= 10_000;
  if (typeof format === 'function' || format?.notation !== undefined || !isLong)
    return writerOf(locale, format);
  return writerOf(locale, { ...format, notation: 'compact' });
}

const wordIn = (words: Record<string, string>, locale: string): string =>
  words[locale.split('-')[0]?.toLowerCase() ?? ''] ?? words['en'] ?? '';

const TABLE: Record<string, string> = { en: 'Data table', ja: 'データの表', zh: '数据表' };

/** "Data table" in the language of `locale`: English, Japanese and Chinese are known. */
export const tableWordOf = (locale: string): string => wordIn(TABLE, locale);

const GROUP: Record<string, string> = { en: 'Group', ja: '種類', zh: '类别' };

/** "Group" in the language of `locale`, as for the table. */
export const groupWordOf = (locale: string): string => wordIn(GROUP, locale);

/** Which of `count` names are written under the axis: every one, or every second, third… */
export function namedEvery(count: number, most: number): number {
  return Math.max(1, Math.ceil(count / most));
}

/** A number that can be a share of a whole: what is below zero, or no number, is none of it. */
export const partOf = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);

/** From the lightest to the strongest color of a heatmap. */
export const STEPS = 5;

/** The step of a value between the least and the largest, from 1 to `STEPS`. */
export function stepOf(value: number, low: number, high: number): number {
  if (high <= low) return STEPS;
  const at = Math.ceil(((value - low) / (high - low)) * STEPS);
  return Math.min(STEPS, Math.max(1, at));
}
