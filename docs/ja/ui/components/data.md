# データ（Data）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

- 行と列: `Table`。並べ替えや行の選択があるなら `DataTable`
- 1 つのものについての項目と値: `DataList`
- 入れ子のもの: `Tree`
- 何千もの行: `VirtualList`
- 使う人が決める順番: `SortableList`
- 付いている短い言葉: `Tags`

## 表 {#tables}

`Table` は、HTML と同じように行を受け取ります。行の名前になる最初のセルは `<th scope="row">` にします。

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

`DataTable` は、行をデータで受け取ります。渡した順番のまま見せて、使う人が何を求めたかを知らせます。並べ替えは自分でするか、サーバーに
してもらいます。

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

`onSelect` を渡すなら、必ず `selectAllLabel` と `selectLabel` でチェックボックスに名前を付けてください。ほかのページで選んだ行は、`selected` に
残ります。

<!-- props: DataTable Column Sort Table -->

## 1 つのものの項目と値 {#facts-about-one-thing}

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

## フォルダー {#folders}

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

右の矢印でフォルダーが開き、左の矢印で閉じます。文字を打つと、その文字で始まる次の項目に移ります。

<!-- props: Tree TreeItem -->

## 何千もの行 {#thousands-of-rows}

`VirtualList` は、見えている所だけを描きます。行の高さはどれも同じです。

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

描いていない行は、ブラウザーの検索では見つかりません。絞り込める `SearchField` を付けてください。数百行までなら、ふつうの一覧のほうが
よいです。

<!-- props: VirtualList -->

## 自分で決める順番 {#an-order-of-the-users-own}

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

動かし方は 3 つあります。持ち手をドラッグする、持ち手の上で矢印キーを押す、持ち手を押して出てくる 2 つのボタンを使う、のどれでもできます。

<!-- props: SortableList -->

## タグ {#tags}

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

`onRemove` が無ければ、見せるだけです。1 つだけなら [`Badge`](./feedback.md#a-state-in-a-word) を使ってください。

<!-- props: Tags -->

## 人、コード、キー {#people-code-and-keys}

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

写真の無い `Avatar` には、名前の頭文字が出ます。`isNamed` を付けると、隣に名前があるので、読み上げソフトは飛ばします。`CodeBlock` は、コードを
色を付けずにそのまま見せます。

<!-- props: Avatar CodeBlock Kbd Code -->

<!-- translated from: 8dc8d28eefcd -->
