/** Which color each shape gets: from a number, from a kind, or said for that shape. */

/** One shape's row of `data`: its code and what is known about it, under keys of your choice. */
export type MapRow = Readonly<Record<string, unknown>>;

/**
 * A color: one of the eight chart colors by its number, or any CSS color, for both themes or one for
 * each. The same as `ChartColor` of `@soroe/charts`.
 */
export type MapColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | string | { light: string; dark: string };

/** One kind of a map that is colored by kinds. */
export type MapCategory = {
  /** What the rows have under the key of `category`. */
  key: string;
  /** Its name, for the legend, the hover and the table. */
  label: string;
  /** Left out, the kinds take the chart colors in order. */
  color?: MapColor;
};

/** How the numbers are written: options of `Intl.NumberFormat`, or your own function. */
export type MapFormat = Intl.NumberFormatOptions | ((value: number) => string);

/** The chart colors there are. A ninth kind starts again at the first. */
const COLORS = 8;

export function colorOf(color: MapColor | undefined, index: number): string {
  if (color === undefined) return `var(--soroe-chart-${(index % COLORS) + 1})`;
  if (typeof color === 'number') return `var(--soroe-chart-${color})`;
  return typeof color === 'string' ? color : `light-dark(${color.light}, ${color.dark})`;
}

const isColor = (value: unknown): value is MapColor =>
  (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= COLORS) ||
  (typeof value === 'string' && value !== '') ||
  (typeof value === 'object' && value !== null && 'light' in value && 'dark' in value);

export function writerOf(locale: string, format: MapFormat | undefined): (value: number) => string {
  if (typeof format === 'function') return format;
  const numbers = new Intl.NumberFormat(locale, format);
  return (value) => numbers.format(value);
}

/** A round step near `raw`: 1, 2, 2.5 or 5 times a power of ten. */
function round(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const found = [1, 2, 2.5, 5, 10].find((times) => times * power >= raw * (1 - 1e-9));
  return (found ?? 10) * power;
}

/**
 * Where the steps of the shading begin and end: `[0, 20, 40, 60]` is three steps. From a count, the
 * steps are equally wide and start and end at round numbers; there may be one more or fewer than
 * asked for.
 */
export function stepsOf(values: readonly number[], steps: number | readonly number[]): number[] {
  if (typeof steps !== 'number') return steps.toSorted((a, b) => a - b);
  if (values.length === 0) return [];
  const [min, max] = [Math.min(...values), Math.max(...values)];
  if (min === max) return [min, max];
  const step = round((max - min) / Math.max(1, Math.floor(steps)));
  const start = Math.floor(min / step + 1e-9) * step;
  const count = Math.max(1, Math.ceil((max - start) / step - 1e-9));
  // Whole multiples of the step, so that 0.1 + 0.2 is written 0.3
  return Array.from({ length: count + 1 }, (_, at) => Number((start + at * step).toPrecision(12)));
}

/** The step a number is in. The last step has its end in it; what is outside is in the nearest. */
export function stepAt(bounds: readonly number[], value: number): number {
  const last = bounds.length - 2;
  const at = bounds.findLastIndex((from) => value >= from);
  return Math.max(0, Math.min(last, at));
}

/** A step of the shading: from a fifth of the color on the surface, for the lowest, to all of it. */
export function shadeOf(color: string, at: number, count: number): string {
  const part = count <= 1 ? 100 : Math.round(20 + (80 * at) / (count - 1));
  return part === 100 ? color : `color-mix(in oklab, ${color} ${part}%, var(--soroe-surface))`;
}

/** What is said about one shape. */
export type Painted = {
  row: MapRow;
  /** Its color. Without one, the shape is drawn as one without data. */
  fill: string | undefined;
  /** Which of the kinds it is, for the pattern. */
  kind: number | undefined;
  value: number | undefined;
  /** The number as it is written. */
  valueText: string | undefined;
  /** The name of its kind. */
  kindText: string | undefined;
};

export type LegendEntry = { fill: string; label: string; kind?: number };

export type Paint = {
  shapes: ReadonlyMap<string, Painted>;
  legend: readonly LegendEntry[];
  /** Whether the legend is steps of one color (numbers) and not kinds. */
  isSteps: boolean;
};

export type PaintProps = {
  data: readonly MapRow[];
  /** The key of the code of a row. */
  country: string;
  value: string | undefined;
  category: string | undefined;
  color: string | undefined;
  categories: readonly MapCategory[] | undefined;
  steps: number | readonly number[];
  tone: MapColor | undefined;
  write: (value: number) => string;
};

const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;

const numberOf = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

/** The kinds there are: as given, or every kind of the rows in the order they come. */
function kindsOf({ data, category, categories }: PaintProps): readonly MapCategory[] {
  if (categories !== undefined || category === undefined) return categories ?? [];
  const keys = new Set(data.map((row) => textOf(row[category])).filter((key) => key !== undefined));
  return Array.from(keys, (key) => ({ key, label: key }));
}

/**
 * The color of every shape that has a row. A color said for the row wins over its kind, and the kind
 * over the number.
 */
export function paintOf(props: PaintProps): Paint {
  const { data, country, value, category, color, steps, tone, write } = props;
  const kinds = kindsOf(props);
  const numbers = value === undefined ? [] : data.map((row) => numberOf(row[value]));
  const bounds = stepsOf(
    numbers.filter((one) => one !== undefined),
    steps,
  );
  const count = Math.max(1, bounds.length - 1);
  const base = colorOf(tone, 0);
  const shapes = new Map<string, Painted>();
  data.forEach((row, at) => {
    const id = textOf(row[country]);
    if (id === undefined) return;
    const number = numbers[at];
    const kindKey = category === undefined ? undefined : textOf(row[category]);
    const kind = kinds.findIndex(({ key }) => key === kindKey);
    const own = color === undefined ? undefined : row[color];
    const fill = ((): string | undefined => {
      if (isColor(own)) return colorOf(own, 0);
      if (kind !== -1) return colorOf(kinds[kind]?.color, kind);
      return number === undefined || bounds.length < 2
        ? undefined
        : shadeOf(base, stepAt(bounds, number), count);
    })();
    shapes.set(id, {
      row,
      fill,
      kind: kind !== -1 && !isColor(own) ? kind : undefined,
      value: number,
      valueText: number === undefined ? undefined : write(number),
      kindText: kind === -1 ? kindKey : kinds[kind]?.label,
    });
  });
  if (kinds.length > 0)
    return {
      shapes,
      isSteps: false,
      legend: kinds.map(({ label, color: own }, kind) => ({
        fill: colorOf(own, kind),
        label,
        kind,
      })),
    };
  return {
    shapes,
    isSteps: true,
    legend: bounds.slice(0, -1).map((from, at) => ({
      fill: shadeOf(base, at, count),
      label: `${write(from)} – ${write(bounds[at + 1] ?? from)}`,
    })),
  };
}
