# 数据（Data）

_在 0.0.3 之后添加（[新内容](../../whats-new.md)）。_

- 行和列：`Table`。要排序或选择行：`DataTable`
- 关于一件东西的信息：`DataList`
- 层层嵌套的内容：`Tree`
- 成千上万行：`VirtualList`
- 由用户决定的顺序：`SortableList`
- 附属于某物的短词：`Tags`

## 表格 {#tables}

`Table` 与 HTML 一样接受行。当一行的第一个单元格是该行的名称时，使用 `<th scope="row">`。

```tsx file=src/Prices.tsx live
import { Table } from '@soroe/ui/react';

export default function Prices() {
  return (
    <Table label="Prices">
      <thead>
        <tr>
          <th scope="col">Coffee</th>
          <th scope="col">250 g</th>
          <th scope="col">1 kg</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">House blend</th>
          <td>$12</td>
          <td>$42</td>
        </tr>
        <tr>
          <th scope="row">Dark roast</th>
          <td>$14</td>
          <td>$48</td>
        </tr>
      </tbody>
    </Table>
  );
}
```

`DataTable` 以数据的形式接受行。它按你给出的顺序显示，并告诉你用户想要什么。请自己排序，或交给服务器：

```tsx file=src/Orders.tsx live
import { Badge, DataTable, Empty, type Column, type Sort } from '@soroe/ui/react';
import { useState } from 'react';

type Order = { id: string; customer: string; total: number; paid: boolean };

const ORDERS: Order[] = [
  { id: '1040', customer: 'Aoi Tanaka', total: 48, paid: true },
  { id: '1041', customer: 'Ben Okafor', total: 12, paid: false },
  { id: '1042', customer: 'Chloé Martin', total: 96, paid: true },
];

const COLUMNS: Column<Order>[] = [
  { id: 'customer', title: 'Customer', sortable: true, cell: ({ customer }) => customer },
  { id: 'total', title: 'Total', sortable: true, end: true, cell: ({ total }) => `$${total}` },
  {
    id: 'paid',
    title: 'State',
    cell: ({ paid }) => (
      <Badge tone={paid ? 'success' : 'warning'}>{paid ? 'Paid' : 'Waiting'}</Badge>
    ),
  },
];

function sorted({ column, direction }: Sort) {
  const turn = direction === 'ascending' ? 1 : -1;
  return ORDERS.toSorted((a, b) =>
    column === 'total' ? turn * (a.total - b.total) : turn * a.customer.localeCompare(b.customer),
  );
}

export default function Orders() {
  const [sort, setSort] = useState<Sort>({ column: 'customer', direction: 'ascending' });
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <DataTable
      label="Orders"
      columns={COLUMNS}
      rows={sorted(sort)}
      sort={sort}
      onSort={setSort}
      selected={selected}
      onSelect={setSelected}
      selectAllLabel="Choose all"
      selectLabel={({ customer }) => `Choose the order of ${customer}`}
      empty={<Empty>No orders yet.</Empty>}
    />
  );
}
```

使用 `onSelect` 时，务必用 `selectAllLabel` 和 `selectLabel` 为复选框命名。在其他页选中的行会保留在 `selected` 中。

<!-- props: DataTable Column Sort Table -->

## 一件东西的信息 {#facts-about-one-thing}

```tsx file=src/Customer.tsx live
import { DataList, Link } from '@soroe/ui/react';

export default function Customer() {
  return (
    <DataList
      items={[
        { name: 'Name', value: 'Aoi Tanaka' },
        { name: 'Email', value: <Link href="mailto:aoi@example.com">aoi@example.com</Link> },
        { name: 'Orders', value: '12' },
      ]}
    />
  );
}
```

<!-- props: DataList -->

## 文件夹 {#folders}

```tsx file=src/Files.tsx live
import { Tree, type TreeItem } from '@soroe/ui/react';
import { useState } from 'react';

const FILES: TreeItem[] = [
  {
    id: 'photos',
    title: 'Photos',
    icon: 'folder',
    children: [
      { id: 'shop', title: 'shop.jpg' },
      { id: 'team', title: 'team.jpg' },
    ],
  },
  { id: 'prices', title: 'prices.pdf' },
];

export default function Files() {
  const [expanded, setExpanded] = useState(['photos']);
  const [selected, setSelected] = useState<string>();
  return (
    <Tree
      label="Files"
      items={FILES}
      expanded={expanded}
      onExpand={setExpanded}
      selected={selected}
      onSelect={setSelected}
    />
  );
}
```

向右键打开文件夹，向左键关闭，输入字母会跳到下一个以它开头的项目。

<!-- props: Tree TreeItem -->

## 成千上万行 {#thousands-of-rows}

`VirtualList` 只绘制看得见的部分。所有行高度相同。

```tsx file=src/VisitLog.tsx live
import { VirtualList } from '@soroe/ui/react';

const VISITS = Array.from({ length: 10_000 }, (_, index) => ({ id: String(index + 1) }));

export default function VisitLog() {
  return (
    <VirtualList label="Visits" items={VISITS} itemHeight={32} height={200}>
      {({ id }) => <>Visit {id}</>}
    </VirtualList>
  );
}
```

浏览器的查找功能找不到没有绘制的行，请提供一个用于筛选的 `SearchField`。少于几百行时，普通列表更好。

<!-- props: VirtualList -->

## 用户自己的顺序 {#an-order-of-the-users-own}

```tsx file=src/Playlist.tsx live
import { SortableList } from '@soroe/ui/react';
import { useState } from 'react';

export default function Playlist() {
  const [songs, setSongs] = useState([
    { id: 'a', title: 'Morning' },
    { id: 'b', title: 'Rain' },
    { id: 'c', title: 'Harbor' },
  ]);
  return (
    <SortableList
      label="Songs"
      items={songs}
      onOrder={setSongs}
      moveLabel={(title) => `Move ${title}`}
      upLabel="Up"
      downLabel="Down"
      movedText={(title, place, count) => `${title}, ${place} of ${count}`}
    />
  );
}
```

移动项目有三种方式：拖动手柄；在手柄上按方向键；或按一下手柄，再使用出现的两个按钮。

<!-- props: SortableList -->

## 标签 {#tags}

```tsx file=src/Filters.tsx live
import { Tags } from '@soroe/ui/react';
import { useState } from 'react';

export default function Filters() {
  const [filters, setFilters] = useState([
    { id: 'paid', title: 'Paid' },
    { id: 'week', title: 'This week' },
  ]);
  return (
    <Tags
      label="Filters"
      items={filters}
      onRemove={(id) => setFilters((all) => all.filter((filter) => filter.id !== id))}
      removeLabel={(title) => `Remove ${title}`}
    />
  );
}
```

没有 `onRemove` 时只用于显示。只有一个时，请使用 [`Badge`](./feedback.md#a-state-in-a-word)。

<!-- props: Tags -->

## 人、代码和按键 {#people-code-and-keys}

```tsx file=src/Small.tsx live
import { Avatar, Code, CodeBlock, Kbd, Stack } from '@soroe/ui/react';

export default function Small() {
  return (
    <Stack>
      <Stack row gap="s">
        <Avatar name="Aoi Tanaka" isNamed /> Aoi Tanaka
      </Stack>
      <p>
        Press <Kbd>Esc</Kbd> to close, or call <Code>close()</Code>.
      </p>
      <CodeBlock label="Install">bun add @soroe/ui@alpha</CodeBlock>
    </Stack>
  );
}
```

没有图片的 `Avatar` 会显示名字的首字母。使用 `isNamed` 时，屏幕阅读器会跳过它，因为名字就在旁边。`CodeBlock` 原样显示代码，不带颜色。

<!-- props: Avatar CodeBlock Kbd Code -->

<!-- translated from: 8dc8d28eefcd -->
