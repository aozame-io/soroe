# 图表

`@soroe/charts` 用 Soroe UI 的外观绘制数字：柱状图（并排或堆叠）、折线图、环形图、排行、散点图、热力图和迷你图。它是一个独立的包，
不用图表的应用不会带上它的任何内容。要把图表放在一个页面上并让用户排列，请看[仪表盘](./components/dashboards.md)。

> `@soroe/charts` 还不在 npm 上。它的名称注册之后，会随下一个版本发布；在那之前，它在仓库的 `packages/charts` 中。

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

Preact 从 `@soroe/charts/preact` 导入，hono/jsx 从 `@soroe/charts/hono` 导入。图表从应用的 [`UiProvider`](./install.md)
读取语言和主题。

- **小。** 底层没有图表库，也不用 canvas。绘图区是 HTML 和 CSS，只有线、圆环和点使用 SVG。
- **HTML 即完整。** 不在浏览器中测量任何东西。服务器写出整个图表，图表跟随所在位置的宽度。悬停时显示的数字由 CSS 实现，
  因此只有 HTML 的页面（例如报告）不用脚本也能显示。只有散点图的点需要页面的脚本才能显示数字。
- **看不见也能读。** 每个图表的数字都以文字形式存在于表格或列表中，系列的名称列在图例中。

## 数据 {#data}

`BarChart` 和 `LineChart` 接受相同的数据：横轴上每个位置一个对象，按顺序排列。`x` 是位置名称所在的键，`series` 的每一项指出一行数字的键。
某一行没有某个系列的数字，或者是 `null` 时，那里没有柱子，折线在那里断开。不会为它编造数字。

两者都接受这些属性：

<!-- props: ChartProps -->

`series` 的一项：

<!-- props: ChartSeries -->

### 数据到达之前 {#numbers-that-are-on-their-way}

获取数据期间，给图表传入 `loading`。还没有任何行时，文字会显示在图表的位置上，高度相同，所以数据到达时周围不会移动。已有的行会保留，文字显示在下方。
`error` 说明什么没有获取到，传入 `onRetry` 后会显示重试按钮。`empty` 用于没有内容可显示的时候。

下面的 `DonutChart`、`BarList`、`ScatterChart` 和 `Heatmap` 也接受这四个属性。`Sparkline` 没有：请用它旁边的文字来说明。

## 柱状图 {#bars}

`BarChart` 比较数量。两个或更多系列在每组中并排。除上面的属性外，它还接受 `stacked`。

### 堆叠柱状图 {#stacked-bars}

使用 `stacked` 时，一行中的各系列是同一根柱子的各部分。柱子的高度是各系列之和；小于零的数字从零线向下。
在总和有意义时使用，例如按来源划分的订单。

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

## 折线图 {#lines}

`LineChart` 显示数字沿某个顺序（通常是时间）的变化。指针所在的位置会显示所有系列的数字。除上面的属性外，它还接受 `area`：
向下到零的浅色填充，最适合只有一个系列的情况。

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

大小不同的两种量（例如访问量和百分比的比率）要画成两个图表。数值轴有意只有一条：有两条时，线在哪里相交取决于轴的选取方式，
并不说明数字本身。

## 目标与上一期 {#a-goal-and-the-period-before}

没有可比较的对象，一个数字说明不了多少。`marks` 在柱状图或折线图中重要的数值处横穿画一条线，线上写着名称。数值轴会延伸到它，
所以还很远的目标也看得见。只有你自己指定的 `min` 或 `max` 会把它排除在外：这时不画线，但屏幕阅读器仍会读出。`dashed` 把系列的线画成虚线：用于不是当前测得的数据，如上周或预测。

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

## 整体的各个部分 {#parts-of-a-whole}

`DonutChart` 用圆环显示整体的各个部分，旁边写着每部分的数字和比例。它适合部分不多、总和有意义的情况。超过约六个时，请把小的合并为“其他”，
或者使用 `BarList`：长度比角度更容易比较。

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

## 排行 {#a-ranking}

`BarList` 是名称和数字的列表，每一项下方有一根条形：按访问量排列的页面、按销售额排列的商品。长名称也放得下，名称还可以是 `Link`。
它按你给出的顺序显示，所以请先排序。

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

## 点 {#points}

`ScatterChart` 是散点图，显示两个数量之间的关系：每个事物一个点，例如拉取请求的大小和合并前经过的小时数。它适合一百到一千个点，
用来看整体的形状，以及远离整体的点。`x` 和 `y` 各写一个键，并说明它衡量什么；`name` 是点的名称所在的键。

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

- 有 `group` 时，每一种点是一个系列，有自己的颜色。各系列轮流使用实心点和圆环，这样颜色不是唯一的标志；`shape` 可以为某个系列指定形状。
- `highlight` 让一部分点更大，并在图例和表格中说明它们有什么特别。
- `log` 把轴变成对数轴：相同的距离表示相同的倍数，而不是相同的差。它适合从很小到很大的数字，例如大小和时长。线画在 10 的幂上，
  轴较短时也画在它们的 2 倍和 5 倍处。零和负数在这种轴上没有位置：这些行只出现在表格中。
- 与柱状图和折线图的轴不同，这里的轴不一定包含零。需要时写 `min: 0`。

指针靠近一个点时，会显示它的名称和数字。点击会选中这个点，用手指轻触会选中最近的点，所以不必正好碰到它。使用键盘时，只用左右方向键（沿 `x`）
或只用上下方向键（沿 `y`）都能到达每一个点。<kbd>Esc</kbd> 取消选择。`onSelect` 用行中 `id` 的值告诉你选中了哪一个，
`selected` 让你自己决定选中哪一个。这些需要页面的脚本。没有脚本时，点和表格仍然都在。

<!-- props: ScatterChartProps ScatterAxis ScatterSeries ScatterHighlight -->

## 用颜色显示两个维度 {#two-things-by-color}

`Heatmap` 显示两件事相交处的数字，例如订单的星期和小时。颜色越深，数字越大，共五级。它用来看规律。准确的数字在悬停时显示，表格中也有。
值为 `null` 的格子是虚线框：那里没有统计，这与零不同。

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

## 迷你图 {#sparkline}

`Sparkline` 是一行数字的形状，和一个词一样小。把它放在当前数字旁边，放在 [`Stat`](./components/data.md) 或表格单元格中。
它没有轴，也没有悬停显示，并且从最小值画到最大值，所以它显示的是方向而不是大小。在 `label` 中说明它显示什么：
屏幕阅读器只能得到这个。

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

## 数值轴 {#the-value-axis}

轴的起点和终点都在刻度线上，刻度线的间隔是 10 的幂的 1、2 或 5 倍：0、200、400、600。轴上有零，所以柱子的高度可以相互比较。
`min` 和 `max` 移动轴的两端，用于数字远离零的折线图，或者应该到 100% 的占比。

`format` 决定数字的写法。把 `Intl.NumberFormat` 的选项传给它，图表会按 `UiProvider` 的语言书写：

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

在轴上，一万以上的数字用简写（`$15K`）；悬停时和表格中写全。行很多时，轴下只写出部分名称，在窄的位置更少。

## 颜色 {#colors}

系列按顺序使用八种图表颜色：第一个系列是 1，第二个是 2。这个顺序的选择，使相邻的颜色对色觉不同的人也能区分开，
并且每种颜色在浅色和深色主题的表面上都足够清晰（3:1）。第九个系列回到第一种颜色，所以在那之前请把小的系列合并为“其他”。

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

指定之后，系列的颜色保持不变：`color: 3` 是第三种图表颜色，任何 CSS 颜色也可以，也可以写成 `{ light, dark }`。
当筛选可能去掉系列时请指定颜色，这样留下的系列不会被重新上色。要在所有地方更改某种颜色，请像[其他令牌](./theming.md)一样，
在自己的 CSS 中设置它的令牌。

在这里红色和绿色不表示坏和好。它们和其他系列一样，只是两个系列。

## 看不见图表时 {#without-seeing-the-chart}

- 柱状图、折线图和热力图下方的“数据表”可以把数字展开为表格。屏幕阅读器读的是这个表格；绘图区对它们隐藏。`table={false}`
  去掉这个链接，但保留给屏幕阅读器的表格。
- `label` 是图表的名称，也是表格的标题。`xLabel` 是表格第一列的表头。
- 对屏幕阅读器来说，`DonutChart` 和 `BarList` 是列表，每个数字都写了出来。
- 散点图的点同时也是一个列表，用方向键从一个点到下一个点。表格中有全部的点。
- `marks` 的名称和数字在表格之前朗读。
- 悬停时显示的数字与表格中的相同。指针不动时，按 <kbd>Esc</kbd> 可以收起它们。
- 迷你图是一张图片：它的 `label` 说明它显示什么。

## 样式 {#styles}

用打包工具构建应用时，样式随图表一起带上，和 Soroe UI 的组件一样。有两种情况需要加一行：

- hono/jsx 在服务器上绘制、且没有处理 CSS 的打包工具的页面，在 `UiProvider` 内放一次 `<ChartStyles />`。它接受严格的
  Content-Security-Policy 所需的 `nonce`。
- 完全不构建的页面，在 `@soroe/ui/styles.css` 之后链接 `@soroe/charts/styles.css`。

<!-- props: ChartStylesProps -->

## 这里没有的 {#what-is-not-here}

缩放，以及任何有两条数值轴的图表。这些请使用图表库，并把上面的图表颜色交给它。
世界地图在 [`@soroe/maps`](./maps.md) 中。

<!-- translated from: 846fa0e06d3d -->
