# データ（Data）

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

`DataTable` は、行をデータで受け取ります。渡した順番のまま表示し、使う人が何を求めたかをアプリに知らせます。並べ替えは自分でするか、サーバーに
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
      selectLabel={({ customer }) => `Choose the order of ${customer}`}
      empty={<Empty>No orders yet.</Empty>}
    />
  );
}
```

`onSelect` を渡すなら、必ず `selectLabel` で行ごとのチェックボックスに名前を付けてください。ほかのページで選んだ行は、`selected` に
残ります。

日付や金額のように、短くて 1 行のままにしたい列には `nowrap` を付けます。入りきらないときは表が横にスクロールします。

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

## フォルダ {#folders}

```tsx file=src/Files.tsx live
import { FolderIcon } from '@soroe/icons/react';
import { Tree, type TreeItem } from '@soroe/ui/react';
import { useState } from 'react';

const FILES: TreeItem[] = [
  {
    id: 'photos',
    title: 'Photos',
    icon: <FolderIcon />,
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

右の矢印でフォルダが開き、左の矢印で閉じます。文字を打つと、その文字で始まる次の項目に移ります。

行にリンクやバッジなどを足すときは、`children` で中身を描きます（0.1.0-alpha.4 より後に追加）。行で Enter を押すと、中の最初のリンクかボタンが押されます。項目は何千あってもかまいません。見える分を先に出し、残りをすぐ後から足すので、ブラウザーの検索でも全部見つかります。

<!-- props: Tree TreeItem -->

## 何千もの行 {#thousands-of-rows}

`VirtualList` は見えている行だけを描きます。行の高さはどれも同じです。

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

描いていない行は、ブラウザーの検索では見つかりません。絞り込みのための `SearchField` を付けてください。数百行までなら、ふつうの一覧のほうが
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
  return <SortableList label="Songs" items={songs} onOrder={setSongs} />;
}
```

動かし方は 3 つあります。持ち手をドラッグする、持ち手の上で矢印キーを押す、持ち手を押して出てくる 2 つのボタンを使う、のどれかです。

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
    />
  );
}
```

`onRemove` が無ければ、タグは表示されるだけです。`tone` を付けた項目は `Badge` と同じ色になります。状態を表すラベルに使ってください。1 つだけなら [`Badge`](./feedback.md#a-state-in-a-word) を使ってください。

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
      <CodeBlock label="Install">bun add @soroe/ui</CodeBlock>
    </Stack>
  );
}
```

写真の無い `Avatar` には、名前の頭文字が出ます。隣に名前があるときは `isNamed` を付けると、読み上げソフトが `Avatar` を飛ばします。`CodeBlock` は、コードを
色を付けずにそのまま見せます。

<!-- props: Avatar CodeBlock Kbd Code -->

## 何人かの人 {#several-people}

`AvatarGroup` は何人かを狭い所に並べます。`max` を超えた分は数になり、読み上げソフトには言葉で伝わります。写真を読み込めなかった `Avatar` には
頭文字が出ます。`square` はチームやプロジェクトに使います。

```tsx file=src/Team.tsx live
import { Avatar, AvatarGroup, Stack } from '@soroe/ui/react';

const people = [
  { name: 'Aoi Tanaka' },
  { name: 'Ben Okafor' },
  { name: 'Chloé Martin' },
  { name: 'Dai Nguyen' },
  { name: 'Eva Novak' },
];

export default function Team() {
  return (
    <Stack row>
      <Avatar name="Design team" square />
      <AvatarGroup label="Members" people={people} max={3} />
    </Stack>
  );
}
```

<!-- props: AvatarGroup -->

## 大事な数字 {#numbers-that-matter}

`Stat` は数字を 1 つ、名前と変化と一緒に見せます。`value` は読む人の国の書き方で書きます。`trend` の矢印は読み上げないので、向きは `change` の
言葉で伝えます。増えるのがいつも良いとは限らないので、変化が良いか悪いかは `tone` で伝えます。

```tsx file=src/Today.tsx live
import { Card, Grid, Stat } from '@soroe/ui/react';

export default function Today() {
  return (
    <Grid>
      <Card>
        <Stat
          label="Orders today"
          value="1,204"
          change="12% more than yesterday"
          trend="up"
          tone="success"
        />
      </Card>
      <Card>
        <Stat
          label="Failed payments"
          value="18"
          change="5 more than yesterday"
          trend="up"
          tone="danger"
        />
      </Card>
    </Grid>
  );
}
```

<!-- props: Stat -->

## 起きたことと、その時刻 {#what-happened-and-when}

`Timeline` は起きたことを線に沿って並べる、順序のあるリストです。`tone` と `icon` は目で見るためのものなので、同じことを `title` の言葉でも伝えます。
`RelativeTime` はある時刻を今からどれだけ離れているかで書きます。言葉はその言語のもので、指すと正確な日時が出ます。`now` を渡すとその時刻から数え、
サーバーとブラウザーが同じ文字を書きます。渡さないと時計に合わせて変わります。

```tsx file=src/OrderHistory.tsx live
import { RelativeTime, Timeline, TimelineItem } from '@soroe/ui/react';

const now = '2026-12-22T12:00:00Z';

export default function OrderHistory() {
  return (
    <Timeline label="History of the order">
      <TimelineItem
        title="Order received"
        time={<RelativeTime date="2026-12-20T09:12:00Z" now={now} />}
      />
      <TimelineItem title="Paid" time={<RelativeTime date="2026-12-20T09:13:00Z" now={now} />}>
        By card ending in 4242.
      </TimelineItem>
      <TimelineItem
        title="Sent"
        time={<RelativeTime date="2026-12-22T11:20:00Z" now={now} />}
        tone="accent"
      />
    </Timeline>
  );
}
```

<!-- props: Timeline TimelineItem RelativeTime -->

## 検索した言葉 {#words-that-were-searched-for}

`Highlight` は文の中の検索した言葉に印を付けます。大文字と小文字は区別しません。

```tsx file=src/Results.tsx live
import { Highlight, Stack } from '@soroe/ui/react';

const titles = ['Button with an icon', 'Buttons joined together', 'Radio button'];

export default function Results() {
  return (
    <Stack gap="s">
      {titles.map((title) => (
        <span key={title}>
          <Highlight query="button">{title}</Highlight>
        </span>
      ))}
    </Stack>
  );
}
```

<!-- props: Highlight -->

<!-- translated from: ad6f2cdb29e5 -->
