# Dashboards

A dashboard is a page of widgets: numbers, charts and lists that people look at every day. `Dashboard` puts them side by side and
lets people arrange them. What goes on it:

- One number and how it changed: [`Stat`](./data.md), with a [`Sparkline`](../charts.md#sparkline)
- Numbers over time, against a goal or against the period before: [`LineChart` and `BarChart`](../charts.md#a-goal-and-the-period-before)
- The parts of a whole: [`DonutChart`](../charts.md#parts-of-a-whole)
- What there is most of: [`BarList`](../charts.md#a-ranking)
- When it is busy: [`Heatmap`](../charts.md#two-things-by-color)
- The period all of them show: [`DateRangePicker` with `presets`](./dates.md#periods-with-one-press)

The charts are in a package of their own, `@soroe/charts`. `Dashboard` does not need it.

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

There are four columns where there is room, two in a narrower place and one on a phone. That depends on the width of the
dashboard and not of the window, so it also fits beside a sidebar. `width` and `height` say how many columns and rows a widget
takes. A row grows with what is in it, so nothing is cut off.

<!-- props: Dashboard DashboardItem -->

## Arranging the widgets

While `editing`, each widget has a handle, a button to remove it and a corner to resize it:

- **With a mouse or a finger**, drag the handle to move the widget and the corner to resize it. <kbd>Esc</kbd> cancels
- **With the keyboard**, the arrow keys on the handle move the widget, and on the corner they resize it
- **With single presses**, a press on the handle opens buttons that do the same. They are for people who can neither drag nor use a keyboard

Screen readers hear where the widget is now and how large it is. In one column there is nothing to resize, so the corner is not there.

A widget has a place in the order and not a position on a grid. That way the same arrangement works in four columns, in two and on a
phone, and it is read in the order in which it is seen. The price is that a space can stay empty beside a large widget: nobody can put
a widget to the right with nothing to its left.

`Dashboard` has no button to start editing or to add a widget. Those belong to your page: a `Button` that turns `editing` on, and a
`Menu` of the widgets that are not there yet.

## Saving the arrangement

`onChange` gives you all widgets in their new order. Save only the id, the width and the height. The titles belong to your app: they
change with the language, and a widget can be gone after an update.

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

## A widget that waits or fails

Each widget loads its own data. Put a `Skeleton` in it while it waits and a `LoadError` when it fails, whose `onRetry` tries again.
That way one slow number does not hold back the others. See [Feedback](./feedback.md#waiting).

## A whole page to copy

The catalog of Soroe UI has a finished page under "Examples / Shop overview": the period on top, eight widgets, adding, undoing and
starting over. Its source is in `packages/ui-catalog/stories/shop`.
