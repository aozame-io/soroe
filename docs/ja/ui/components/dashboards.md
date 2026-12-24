# ダッシュボード（Dashboards）

ダッシュボードは、毎日見る数、チャート、一覧をウィジェットとして並べたページです。`Dashboard` はウィジェットを横に並べ、使う人が自分で配置を変えられるようにします。
載せるものは次の部品で作れます。

- 1 つの数とその変化: [`Stat`](./data.md) と[スパークライン](../charts.md#sparkline)
- 時間に沿った数。目標や前の期間とも比べられます: [`LineChart` と `BarChart`](../charts.md#a-goal-and-the-period-before)
- 全体の内訳: [`DonutChart`](../charts.md#parts-of-a-whole)
- 何が多いか: [`BarList`](../charts.md#a-ranking)
- いつ混むか: [`Heatmap`](../charts.md#two-things-by-color)
- 全部のウィジェットが表す期間: [`presets` を付けた `DateRangePicker`](./dates.md#periods-with-one-press)

チャートは `@soroe/charts` という別のパッケージにあります。`Dashboard` だけなら要りません。

```tsx file=src/Overview.tsx live=640
import { BarList, DonutChart } from '@soroe/charts/react';
import { Button, Dashboard, Empty, Stack, Stat, type DashboardItem } from '@soroe/ui/react';
import { useState } from 'react';

const FIRST: DashboardItem[] = [
  { id: 'orders', title: 'Orders', titleHidden: true },
  { id: 'returns', title: 'Returns', titleHidden: true },
  { id: 'sources', title: 'Where orders come from', width: 2, height: 2 },
  { id: 'pages', title: 'Pages by visits', width: 2 },
];

function show({ id }: DashboardItem) {
  if (id === 'orders')
    return (
      <Stat label="Orders" value="1,204" change="+8% on last week" trend="up" tone="success" />
    );
  if (id === 'returns')
    return <Stat label="Returns" value="31" change="−4 on last week" trend="down" tone="success" />;
  if (id === 'sources')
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
  return (
    <BarList
      label="Pages by visits"
      items={[
        { label: 'Home', value: 4210 },
        { label: 'House blend', value: 1890 },
        { label: 'Delivery and returns', value: 640 },
      ]}
    />
  );
}

export default function Overview() {
  const [items, setItems] = useState(FIRST);
  const [editing, setEditing] = useState(false);
  return (
    <Stack>
      <Button onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Arrange'}</Button>
      <Dashboard
        label="Overview"
        items={items}
        editing={editing}
        onChange={setItems}
        empty={
          <Empty
            title="No widgets"
            actions={<Button onClick={() => setItems(FIRST)}>Start over</Button>}
          />
        }
      >
        {show}
      </Dashboard>
    </Stack>
  );
}
```

列の数は、広い場所では 4 つ、狭い場所では 2 つ、スマートフォンでは 1 つです。ウィンドウではなくダッシュボードの幅で決まるので、サイドバーの横に置いても収まります。
`width` と `height` には、ウィジェットが使う列と行の数を書きます。行は中身に合わせて高くなるので、中身は切れません。

<!-- props: Dashboard DashboardItem -->

## ウィジェットの配置を変える {#arranging-the-widgets}

`editing` の間は、どのウィジェットにも、つまみ、外すボタン、大きさを変える隅が付きます。操作のしかたは 3 つあります。

- **マウスか指**: つまみをドラッグすると動き、隅をドラッグすると大きさが変わります。<kbd>Esc</kbd> で取り消します
- **キーボード**: つまみの上の矢印キーで動き、隅の上の矢印キーで大きさが変わります
- **押すだけ**: つまみを押すと、同じことができるボタンが出ます。ドラッグもキーボードも使えない人のためのものです

スクリーンリーダーには、ウィジェットの今の位置と大きさが伝わります。1 列のときは大きさを変えられないので、隅は出ません。

ウィジェットが持つのは並び順で、格子の上の位置ではありません。そのため、同じ配置が 4 列でも 2 列でもスマートフォンでも使え、見える順のとおりに読み上げられます。
その代わり、大きいウィジェットの横に空きが残ることがあります。左を空けたまま右に置くこともできません。

編集を始めるボタンとウィジェットを足すボタンは `Dashboard` に入っていません。どちらもページの側に置きます。`editing` を切り替える `Button` と、まだ載っていない
ウィジェットを並べた `Menu` で作れます。

## 配置を保存する {#saving-the-arrangement}

`onChange` には、全部のウィジェットが新しい順で渡されます。保存するのは id、幅、高さだけにします。題名はアプリの側のものです。言語によって変わり、
アプリの更新でウィジェットが無くなることもあります。

```tsx file=src/savedWidgets.ts
import type { DashboardItem } from '@soroe/ui/react';

const KEY = 'overview';

export function save(items: readonly DashboardItem[]) {
  const places = items.map(({ id, width, height }) => ({ id, width, height }));
  localStorage.setItem(KEY, JSON.stringify(places));
}

/** `all` is every widget the app has, by its id. */
export function restore(all: ReadonlyMap<string, DashboardItem>, first: DashboardItem[]) {
  const saved = localStorage.getItem(KEY);
  if (saved === null) return first;
  const places = JSON.parse(saved) as Pick<DashboardItem, 'id' | 'width' | 'height'>[];
  return places.flatMap((place) => {
    const known = all.get(place.id);
    return known === undefined ? [] : [{ ...known, ...place }];
  });
}
```

## 読み込み中と失敗 {#a-widget-that-waits-or-fails}

データはウィジェットごとに読み込みます。待っている間は `Skeleton` を、失敗したら `LoadError` を中に置きます。`LoadError` の `onRetry` でやり直せます。こうすると、遅い数が 1 つあってもほかのウィジェットは待たされません。
[知らせる](./feedback.md#waiting)を見てください。

## 写して使えるページ {#a-whole-page-to-copy}

Soroe UI のカタログの「Examples / Shop overview」に、出来上がったページがあります。上に期間、その下に 8 つのウィジェットがあり、足す、元に戻す、最初に戻す操作もできます。
ソースは `packages/ui-catalog/stories/shop` にあります。

<!-- translated from: e2a55846921e -->
