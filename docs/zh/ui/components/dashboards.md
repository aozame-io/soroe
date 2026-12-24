# 仪表盘（Dashboards）

仪表盘是由小组件组成的页面：人们每天查看的数字、图表和列表。`Dashboard` 把它们并排放置，并让用户自己排列。可以放在上面的内容：

- 一个数字及其变化：[`Stat`](./data.md)，配上[迷你图](../charts.md#sparkline)
- 随时间变化的数字，与目标或上一期比较：[`LineChart` 和 `BarChart`](../charts.md#a-goal-and-the-period-before)
- 整体的各个部分：[`DonutChart`](../charts.md#parts-of-a-whole)
- 哪些最多：[`BarList`](../charts.md#a-ranking)
- 什么时候忙：[`Heatmap`](../charts.md#two-things-by-color)
- 所有小组件显示的时间段：[带 `presets` 的 `DateRangePicker`](./dates.md#periods-with-one-press)

图表在单独的包 `@soroe/charts` 中。`Dashboard` 本身不需要它。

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

空间足够时有四列，较窄时两列，手机上一列。这取决于仪表盘的宽度，而不是窗口的宽度，所以放在侧边栏旁边也合适。`width` 和 `height`
表示小组件占几列、几行。行高会随内容增加，所以内容不会被截断。

<!-- props: Dashboard DashboardItem -->

## 排列小组件 {#arranging-the-widgets}

在 `editing` 期间，每个小组件都有一个手柄、一个移除按钮和一个用来调整大小的角：

- **用鼠标或手指**：拖动手柄移动小组件，拖动角调整大小。按 <kbd>Esc</kbd> 取消
- **用键盘**：在手柄上按方向键移动小组件，在角上按方向键调整大小
- **只用点按**：按一下手柄，会出现作用相同的按钮，供既不能拖动也不能使用键盘的人使用

屏幕阅读器会读出小组件现在的位置和大小。只有一列时没有可调整的大小，所以不显示角。

小组件拥有的是顺序，而不是网格上的位置。这样，同一种排列在四列、两列和手机上都适用，并且按看到的顺序朗读。代价是较大的小组件旁边可能留有空位：
不能把小组件放在右边而让左边空着。

`Dashboard` 没有开始编辑或添加小组件的按钮。它们属于你的页面：一个切换 `editing` 的 `Button`，和一个列出尚未放上的小组件的 `Menu`。

## 保存排列 {#saving-the-arrangement}

`onChange` 会按新的顺序给出全部小组件。请只保存 id、宽度和高度。标题属于你的应用：它们随语言变化，而且更新之后某个小组件可能已不存在。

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

## 等待或失败的小组件 {#a-widget-that-waits-or-fails}

每个小组件加载自己的数据。等待时在其中放 `Skeleton`，失败时放 `LoadError`，它的 `onRetry` 可以重试。这样一个缓慢的数字不会拖住其他小组件。请看[反馈](./feedback.md#waiting)。

## 可以复制的完整页面 {#a-whole-page-to-copy}

Soroe UI 的目录中，“Examples / Shop overview”是一个完成的页面：顶部是时间段，下面是八个小组件，还可以添加、撤销和恢复最初的排列。
它的源代码在 `packages/ui-catalog/stories/shop` 中。

<!-- translated from: e2a55846921e -->
