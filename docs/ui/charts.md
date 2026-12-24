# Charts

`@soroe/charts` draws numbers in the look of Soroe UI: a bar chart, side by side or stacked, a line chart, a
donut chart, a ranking, a scatter chart, a heatmap and a sparkline. It is a package of its own, so an app without charts carries none of
it. To put charts on one page and let people arrange them, see [Dashboards](./components/dashboards.md).

> `@soroe/charts` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/charts`.

```sh
bun add @soroe/charts @soroe/ui
```

```tsx file=src/Orders.tsx live=330
import { BarChart } from '@soroe/charts/react';

const months = [
  { month: 'Jan', orders: 420, returns: 31 },
  { month: 'Feb', orders: 380, returns: 24 },
  { month: 'Mar', orders: 510, returns: 40 },
  { month: 'Apr', orders: 560, returns: 38 },
  { month: 'May', orders: 610, returns: 52 },
  { month: 'Jun', orders: 590, returns: 47 },
];

export default function Orders() {
  return (
    <BarChart
      label="Orders and returns by month"
      data={months}
      x="month"
      xLabel="Month"
      series={[
        { key: 'orders', label: 'Orders' },
        { key: 'returns', label: 'Returns' },
      ]}
    />
  );
}
```

For Preact import from `@soroe/charts/preact`, for hono/jsx from `@soroe/charts/hono`. The charts read the locale and
the theme from the [`UiProvider`](./install.md) of your app.

- **Small.** There is no chart library underneath and no canvas. The plot is HTML and CSS, with SVG only for lines,
  rings and points.
- **Complete in the HTML.** Nothing is measured in the browser. A server writes the whole chart, and it follows the
  width of its place. The numbers on hover are CSS, so a page that is only HTML, such as a report, shows them
  without any script. Only the points of a scatter chart need the script of the page to say theirs.
- **Read without seeing it.** The numbers of every chart are there as text, in a table or in a list, and series are named
  in a legend.

## Data

`BarChart` and `LineChart` take the same data: one object for each place along the horizontal axis, in order. `x` is the key of its
name, and each entry of `series` names the key of one row of numbers. A row without a number for a series, or with
`null`, has no bar there and leaves a gap in the line. Nothing is made up for it.

Both take these props:

<!-- props: ChartProps -->

An entry of `series`:

<!-- props: ChartSeries -->

### Numbers that are on their way

While the numbers are fetched, give the chart `loading`. With no rows yet, the words take the place of the plot and are as high as it, so nothing
moves when the numbers come. Rows that are already there stay, and the words go below them. `error` says what did not come, with a button for
`onRetry`, and `empty` is for when there is nothing to show.

`DonutChart`, `BarList`, `ScatterChart` and `Heatmap` below take the same four. A `Sparkline` does not: it stands beside words that say it.

## Bars

`BarChart` compares amounts. Two or more series stand side by side in each group. Besides the props above it takes
`stacked`.

### Stacked bars

With `stacked`, the series of a row are parts of one bar. The height of a bar is the sum of its series; numbers below
zero go down from the zero line. Use it when the sum means something, such as orders by where they came from.

```tsx file=src/Sources.tsx live=330
import { BarChart } from '@soroe/charts/react';

const months = [
  { month: 'Jan', online: 240, store: 130, phone: 50 },
  { month: 'Feb', online: 230, store: 110, phone: 40 },
  { month: 'Mar', online: 320, store: 150, phone: 40 },
  { month: 'Apr', online: 370, store: 150, phone: 40 },
];

export default function Sources() {
  return (
    <BarChart
      label="Orders by month and by where they came from"
      data={months}
      x="month"
      stacked
      series={[
        { key: 'online', label: 'Online' },
        { key: 'store', label: 'Store' },
        { key: 'phone', label: 'Phone' },
      ]}
    />
  );
}
```

## Lines

`LineChart` shows how numbers change along an order, most often time. The numbers of all series show for the place
the pointer is at. Besides the props above it takes `area`: a light fill down to zero, which is best with one
series.

```tsx file=src/Visits.tsx live=330
import { LineChart } from '@soroe/charts/react';

const days = [
  { day: 'Mon', visits: 1240, signups: 96 },
  { day: 'Tue', visits: 1310, signups: 110 },
  { day: 'Wed', visits: 1180, signups: 92 },
  { day: 'Thu', visits: null, signups: null },
  { day: 'Fri', visits: 1420, signups: 131 },
  { day: 'Sat', visits: 980, signups: 70 },
  { day: 'Sun', visits: 1020, signups: 74 },
];

export default function Visits() {
  return (
    <LineChart
      label="Visits and sign-ups by day"
      data={days}
      x="day"
      series={[
        { key: 'visits', label: 'Visits' },
        { key: 'signups', label: 'Sign-ups' },
      ]}
    />
  );
}
```

Two measures of different size, such as visits and a rate in percent, are two charts. There is one value axis, on
purpose: with two, where the lines cross depends on how the axes were chosen and says nothing about the numbers.

## A goal and the period before

A number says little without another one to compare it with. `marks` draws a line across a bar or line chart at a number that
matters, with its name on it. The value axis reaches it, so a goal that is still far away is seen too. Only a `min` or
`max` of your own can leave it out: then there is no line, and screen readers still hear it. `dashed`
draws the line of a series broken: for what is not measured now, such as last week or a forecast.

```tsx file=src/Goal.tsx live=330
import { LineChart } from '@soroe/charts/react';

const days = [
  { day: 'Mon', now: 1820, before: 1610 },
  { day: 'Tue', now: 1930, before: 1700 },
  { day: 'Wed', now: 1760, before: 1840 },
  { day: 'Thu', now: 2140, before: 1790 },
  { day: 'Fri', now: 2380, before: 2050 },
];

export default function Goal() {
  return (
    <LineChart
      label="Revenue by day, against last week"
      data={days}
      x="day"
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      series={[
        { key: 'now', label: 'This week' },
        { key: 'before', label: 'Last week', dashed: true },
      ]}
      marks={[{ value: 2000, label: 'Goal' }]}
    />
  );
}
```

<!-- props: ChartMark -->

## Parts of a whole

`DonutChart` shows the parts of a whole as a ring, with the number and the share of each part beside it. It is for a few parts
whose sum means something. With more than about six, put the small ones together as "Other", or take a `BarList`:
lengths are easier to compare than angles.

```tsx file=src/Share.tsx live=260
import { DonutChart } from '@soroe/charts/react';

export default function Share() {
  return (
    <DonutChart
      label="Orders by where they came from"
      totalLabel="Orders"
      items={[
        { label: 'Online', value: 802 },
        { label: 'Store', value: 310 },
        { label: 'Phone', value: 92 },
      ]}
    />
  );
}
```

<!-- props: DonutChartProps -->

## A ranking

`BarList` is a list of names with their numbers and a bar below each: pages by visits, products by sales. Long names have
room, and a name can be a `Link`. It shows the items in the order you give them, so sort them first.

```tsx file=src/Pages.tsx live=260
import { BarList } from '@soroe/charts/react';
import { Link } from '@soroe/ui/react';

export default function Pages() {
  return (
    <BarList
      label="Pages by visits"
      items={[
        { label: <Link href="#home">Home</Link>, value: 4210 },
        { label: <Link href="#blend">House blend, 200 g</Link>, value: 1890 },
        { label: <Link href="#returns">Delivery and returns</Link>, value: 640 },
        { label: <Link href="#about">About us</Link>, value: 215 },
      ]}
    />
  );
}
```

<!-- props: BarListProps BarListItem -->

## Points

`ScatterChart` shows how two measures go together: one point for each thing, such as the size of a pull request and the
hours until it was merged. It is for a hundred to a thousand points, where the shape of the cloud matters, and the points
far away from it. `x` and `y` each name a key and say what it measures; `name` is the key of the name of a point.

```tsx file=src/Merged.tsx live=390
import { ScatterChart } from '@soroe/charts/react';

const pulls = [
  { name: 'Fix a typo', lines: 2, hours: 0.4, kind: 'fix' },
  { name: 'Round the totals', lines: 14, hours: 1.2, kind: 'fix' },
  { name: 'Retry the upload', lines: 38, hours: 30, kind: 'fix' },
  { name: 'Close the menu', lines: 9, hours: 3.5, kind: 'fix' },
  { name: 'Dark theme', lines: 640, hours: 52, kind: 'feature' },
  { name: 'Export as CSV', lines: 210, hours: 9, kind: 'feature' },
  { name: 'Sign in with a code', lines: 1250, hours: 71, kind: 'feature' },
  { name: 'Sort the table', lines: 96, hours: 5, kind: 'feature' },
  { name: 'Search in names', lines: 170, hours: 16, kind: 'feature' },
];

export default function Merged() {
  return (
    <ScatterChart
      label="Pull requests by size and time to merge"
      data={pulls}
      name="name"
      nameLabel="Pull request"
      x={{ key: 'lines', label: 'Lines changed', log: true }}
      y={{ key: 'hours', label: 'Hours until merged', log: true }}
      group="kind"
      series={[
        { key: 'feature', label: 'Feature' },
        { key: 'fix', label: 'Fix' },
      ]}
      highlight={{ label: 'More than a day', when: (row) => Number(row['hours']) > 24 }}
      marks={[{ value: 24, label: 'One day' }]}
    />
  );
}
```

- With `group`, each kind of point is a series with its color. The series take turns between filled dots and rings, so
  that the color is not the only sign; `shape` says it for one series.
- `highlight` makes some points larger, and says in the legend and in the table what is special about them.
- `log` makes an axis logarithmic: the same distance is the same factor, not the same amount. It is for numbers from very
  small to very large, such as sizes and durations. The lines are at powers of ten, and at 2 and 5 times them on a short
  axis. Zero and what is below it have no place on such an axis: these rows are only in the table.
- Unlike the axis of bars and lines, the axes here do not have to have zero on them. Say `min: 0` to have it.

Near a point, the pointer shows its name and its numbers. A click chooses the point, and a tap chooses the nearest one, so
nobody has to hit it. With the keyboard, every point is reached with the left and right arrows alone, which go along `x`,
and with up and down alone, which go along `y`. <kbd>Esc</kbd> lets the point go. `onSelect` tells you which one is chosen, by
what is under `id` in its row, and `selected` lets you choose it yourself. This needs the script of the page. Without it,
the points and the table are there all the same.

<!-- props: ScatterChartProps ScatterAxis ScatterSeries ScatterHighlight -->

## Two things by color

`Heatmap` shows where two things meet, such as the weekday and the hour of orders. The stronger the color, the larger the
number, in five steps. It is for patterns. The exact number shows on hover and is in the table. A field with `null` is
dashed: nothing was counted there, which is not the same as zero.

```tsx file=src/Busy.tsx live=300
import { Heatmap } from '@soroe/charts/react';

const hours = ['9', '10', '11', '12', '13', '14', '15', '16'];

export default function Busy() {
  return (
    <Heatmap
      label="Orders by weekday and hour"
      rowLabel="Weekday"
      columns={hours}
      rows={[
        { label: 'Mon', values: [4, 9, 21, 38, 30, 12, 8, 6] },
        { label: 'Tue', values: [5, 11, 24, 41, 33, 15, 9, 7] },
        { label: 'Wed', values: [3, 8, 19, 35, 28, 11, 7, 5] },
        { label: 'Thu', values: [6, 12, 26, 44, 36, 16, 10, 8] },
        { label: 'Fri', values: [8, 15, 31, 52, 43, 22, 14, null] },
      ]}
    />
  );
}
```

<!-- props: HeatmapProps HeatmapRow -->

## Sparkline

`Sparkline` is the shape of a row of numbers, as small as a word. Put it beside the number of now, in a
[`Stat`](./components/data.md) or a table cell. It has no axis and no hover, and it goes from its smallest value to
its largest, so it shows the direction and not the size. Say in `label` what it shows: that is all screen readers get.

```tsx file=src/Week.tsx live
import { Sparkline } from '@soroe/charts/react';
import { Card, Stat } from '@soroe/ui/react';

const weeks = [120, 132, 128, 141, 150, 147, 139, 158, 163, 160, 171, 176];

export default function Week() {
  return (
    <Card>
      <Stat
        label="Orders this week"
        value="176"
        change="5 more than last week"
        trend="up"
        tone="success"
        hint={<Sparkline label="Orders in the last 12 weeks: up from 120 to 176" values={weeks} />}
      />
    </Card>
  );
}
```

<!-- props: SparklineProps -->

## The value axis

The axis starts and ends on a line, and the lines are 1, 2 or 5 times a power of ten apart: 0, 200, 400, 600. It has
zero on it, so the heights of bars can be compared. `min` and `max` move its ends, for a line chart of numbers that
are far from zero, or for a share that should go up to 100%.

`format` says how the numbers are written. Give it the options of `Intl.NumberFormat`, and the chart writes them for
the locale of `UiProvider`:

```tsx file=src/Profit.tsx live=330
import { BarChart } from '@soroe/charts/react';

const quarters = [
  { quarter: 'Q1', profit: 12_400 },
  { quarter: 'Q2', profit: -3200 },
  { quarter: 'Q3', profit: 8100 },
  { quarter: 'Q4', profit: -900 },
];

export default function Profit() {
  return (
    <BarChart
      label="Profit by quarter"
      data={quarters}
      x="quarter"
      series={[{ key: 'profit', label: 'Profit', color: 3 }]}
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
    />
  );
}
```

Along the axis, numbers from ten thousand are written short (`$15K`); on hover and in the table they are written in
full. With many rows only some names are written under the axis, and fewer still in a narrow place.

## Colors

The series take the eight chart colors in order: the first series is 1, the second 2. The order is chosen so that
neighbors stay apart for people who see colors differently, and each color is clear enough on the surface of the
light and of the dark theme (3:1). A ninth series starts again at the first, so put the small ones together as
"Other" before that.

| Token             | Light     | Dark      |
| ----------------- | --------- | --------- |
| `--soroe-chart-1` | `#5b5bd6` | `#8f8ff0` |
| `--soroe-chart-2` | `#d9541e` | `#e76624` |
| `--soroe-chart-3` | `#00907a` | `#00a888` |
| `--soroe-chart-4` | `#a87400` | `#d28e05` |
| `--soroe-chart-5` | `#d6478a` | `#e24d8b` |
| `--soroe-chart-6` | `#008a17` | `#0aac23` |
| `--soroe-chart-7` | `#257de0` | `#338ced` |
| `--soroe-chart-8` | `#e03a3c` | `#eb6263` |

A series keeps its color when you say it: `color: 3` is the third chart color, and any CSS color works too, also as
`{ light, dark }`. Say it when a filter can take series away, so that the ones that stay are not painted anew. To
change a color everywhere, set its token in your own CSS, as for the [other tokens](./theming.md).

Red and green do not mean bad and good here. They are two series like the others.

## Without seeing the chart

- Under a bar chart, a line chart and a heatmap, "Data table" opens the numbers as a table. That table is what screen readers read; the plot is
  hidden from them. `table={false}` takes the link away and keeps the table for screen readers.
- `label` is the name of the chart and the caption of the table. `xLabel` is the heading of its first column.
- `DonutChart` and `BarList` are lists for screen readers, with every number written out.
- The points of a scatter chart are also a list, where the arrow keys go from one to the next. The table has all of them.
- The names and numbers of `marks` are read before the table.
- The numbers on hover are the same as in the table. <kbd>Esc</kbd> puts them away while the pointer stays.
- A sparkline is one picture: its `label` says what it shows.

## Styles

The styles come with the charts when a bundler builds your app, as for the components of Soroe UI. Two cases need
one line:

- A page that hono/jsx draws on a server without a bundler for CSS puts `<ChartStyles />` on the page once, inside
  `UiProvider`. It takes the `nonce` of a strict Content-Security-Policy.
- A page without a build at all links `@soroe/charts/styles.css` after `@soroe/ui/styles.css`.

<!-- props: ChartStylesProps -->

## What is not here

Zooming, and anything with two value axes. For those, take a chart library and give it
the chart colors above. A map of the world is in [`@soroe/maps`](./maps.md).
