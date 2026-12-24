/** What the scatter chart takes. */
import type { ChartColor, ChartFormat, ChartMark, ChartRow } from './data';
import type { StateProps } from './state';

export type ScatterAxis = {
  /** The key of its number in each row of `data`. */
  key: string;
  /** What it measures, written at the axis: `Lines changed`. */
  label: string;
  /**
   * Logarithmic: each step is ten times the one before. For numbers from very small to very large, such
   * as sizes and durations. Numbers that are not above zero have no place on it.
   */
  log?: boolean;
  /** Where the axis starts. Left out, at a round number below the smallest value. */
  min?: number;
  /** Where the axis ends. Left out, at a round number above the largest value. */
  max?: number;
  /** How its numbers are written: options of `Intl.NumberFormat`, or a function. */
  format?: ChartFormat;
};

export type ScatterSeries = {
  /** What is under `group` in the rows of this series. */
  key: string;
  /** Its name, for the legend, the points and the table. */
  label: string;
  /** Left out, the series take the chart colors in order: the first is 1, the second 2. */
  color?: ChartColor;
  /** A filled dot or a ring. Left out, the series take turns, so that the color is not the only sign. */
  shape?: 'dot' | 'ring';
};

export type ScatterHighlight = {
  /** What is special about these points, for the legend, the points and the table: `Took over a day`. */
  label: string;
  /** Says whether the point of a row is one of them. */
  when: (row: ChartRow) => boolean;
};

export type ScatterChartProps = StateProps & {
  /** What the chart shows, in a few words: its name for screen readers, and the caption of its table. */
  label: string;
  /** One row for each point. */
  data: readonly ChartRow[];
  /** The key of the name of a point. */
  name: string;
  /** What is measured from left to right. */
  x: ScatterAxis;
  /** What is measured from bottom to top. */
  y: ScatterAxis;
  /** The key of the kind of a point: each kind is a series, with its color and its shape. */
  group?: string;
  /** The kinds of points, with their names. Rows of any other kind are left out. Left out, every kind there is. */
  series?: readonly ScatterSeries[];
  /** Points that stand out: they are larger, and on top of the others. */
  highlight?: ScatterHighlight;
  /** Lines across the plot at a number of `y` that matters, such as a goal. The axis reaches them, unless its `min` or `max` leave them out. */
  marks?: readonly ChartMark[];
  /** The key of what tells the rows apart. Left out, `id`; rows without one go by their place in `data`. */
  id?: string;
  /** The id of the point that is chosen, or `null` for none. Left out, the chart keeps it itself. */
  selected?: string | null;
  /** Called with the id and the row of a point that is clicked, tapped or reached with the arrow keys, and with `null` when none is chosen any more. */
  onSelect?: (id: string | null, row: ChartRow | undefined) => void;
  /** The height of the plot in pixels, without the legend and the names of the axes. Left out, 240. */
  height?: number;
  /** The names of the series and of the highlight above the plot. Left out, they are there when there are two series or a highlight. */
  legend?: boolean;
  /** `false` takes away the link that opens the numbers as a table. Screen readers get the table either way. */
  table?: boolean;
  /** The heading of the first column of the table: what a point is, such as `Pull request`. */
  nameLabel?: string;
  /** The heading of the column with the series. Left out: "Group", in English, Japanese or Chinese. */
  groupLabel?: string;
  /** The words of the link to the table. Left out: "Data table", in English, Japanese or Chinese. */
  tableLabel?: string;
  /** A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};
