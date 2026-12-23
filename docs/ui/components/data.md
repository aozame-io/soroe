# Data

- Rows and columns: `Table`. To sort them or choose some: `DataTable`
- The facts about one thing: `DataList`
- Things inside of things: `Tree`
- Thousands of rows: `VirtualList`
- A table to work in as in a spreadsheet: `DataGrid`
- An order that the user decides: `SortableList`
- Cards that go from one column to another: `Board`
- Short words that belong to something: `Tags`

## Tables

`Table` takes the rows as in HTML. The first cell of a row is a `<th scope="row">` when it names the row.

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

`DataTable` takes the rows as data. It shows them in the order you give, and tells you what the user asks for. Sort them yourself, or let your server do it:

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

With `onSelect`, always give the checkbox of each row a name with `selectLabel`. Rows that were chosen on another page
stay in `selected`.

Give a column `nowrap` when its values are short and must stay on one line, such as dates and amounts. The table scrolls sideways when there is no room.

<!-- props: DataTable Column Sort Table -->

## A table to edit

`DataGrid` is a table to work in as in a spreadsheet. The arrow keys go from cell to cell. Enter, F2, a double click or simply typing edits a cell. Enter keeps the change and goes down, Tab goes on beside it, Escape drops it.

```tsx file=src/StockGrid.tsx live=240
import { DataGrid, type GridColumn } from '@soroe/ui/react';
import { useState } from 'react';

type Item = { id: string; name: string; count: string; price: string };

const columns: GridColumn<Item>[] = [
  { id: 'name', title: 'Name', value: ({ name }) => name, edit: 'text' },
  { id: 'count', title: 'Count', value: ({ count }) => count, edit: 'number', end: true },
  { id: 'price', title: 'Price', value: ({ price }) => price, edit: 'number', end: true },
  {
    id: 'total',
    title: 'Total',
    value: ({ count, price }) => String(Number(count) * Number(price)),
    end: true,
  },
];

export default function StockGrid() {
  const [rows, setRows] = useState<Item[]>([
    { id: 'a', name: 'Coffee beans', count: '12', price: '8' },
    { id: 'b', name: 'Paper filters', count: '40', price: '3' },
    { id: 'c', name: 'Milk', count: '6', price: '2' },
  ]);
  return (
    <DataGrid
      label="Stock"
      columns={columns}
      rows={rows}
      onEdit={(row, column, value) => {
        // A count that is not a number is not kept
        if (column !== 'name' && !/^\d+$/.test(value)) return;
        setRows(rows.map((other) => (other.id === row.id ? { ...other, [column]: value } : other)));
      }}
    />
  );
}
```

A column says with `edit` how its cells are edited: `'text'`, `'number'`, or a list of choices as `[{ id, title }]`. Without `edit` its cells are only read, such as a total. The values are texts. `onEdit` gets the new one, and your code checks it and puts it into the rows. A value that it does not put there is not kept.

To only show, sort and choose rows, use `DataTable`. With an input method, such as the one for Japanese, press Enter or F2 before typing: a word that is typed on the cell itself does not start the editing.

<!-- props: DataGrid GridColumn -->

## Facts about one thing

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

## Folders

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

The right arrow opens a folder, the left one closes it, and letters go to the next item that starts with them.

Added after 0.1.0-alpha.4: to put more in a row, such as a link or a badge, draw it with `children`. Enter on the row presses the first link or button in it. Thousands of items are fine: those in sight come first and the others right after, so the search of the browser finds them all.

<!-- props: Tree TreeItem -->

## Thousands of rows

`VirtualList` only draws what is in sight. All rows have the same height.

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

The search of the browser does not find rows that are not drawn. Offer a `SearchField` that filters them. For less than a few hundred rows, a plain list is
better.

<!-- props: VirtualList -->

## An order of the user's own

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

There are three ways to move an item: drag the handle, press the arrow keys on it, or press it and use the two buttons that show up.

<!-- props: SortableList -->

## Cards in columns

`Board` shows cards in columns, such as tasks by their state. The cards are one list in your state, each with the id of its column. Those of one column are in their order.

```tsx file=src/TaskBoard.tsx live=280
import { Board } from '@soroe/ui/react';
import { useState } from 'react';

const columns = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' },
];

export default function TaskBoard() {
  const [tasks, setTasks] = useState([
    { id: 'a', title: 'Write the plan', column: 'todo' },
    { id: 'b', title: 'Book a room', column: 'todo' },
    { id: 'c', title: 'Invite the team', column: 'doing' },
  ]);
  return <Board label="Tasks" columns={columns} items={tasks} onMove={setTasks} />;
}
```

A card moves in three ways: drag its handle, press the arrow keys on it, or press it and use the buttons that show up. The left and right arrows go to the column beside. `onMove` gets all cards with the moved one in its new place. Its second argument says which card went where, for your server. `children` draws a card with more than its title. In a narrow place the columns go below each other.

<!-- props: Board BoardColumn -->

## Tags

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

Without `onRemove`, they only show. An item with a `tone` takes the color of a `Badge`, for labels that say a state. For a single one, use a [`Badge`](./feedback.md#a-state-in-a-word).

<!-- props: Tags -->

## People, code and keys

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

An `Avatar` without a picture shows the first letters of the name. With `isNamed`, screen readers skip it, because the name is
beside it. `CodeBlock` shows code as it is, without colors.

<!-- props: Avatar CodeBlock Kbd Code -->

## Several people

`AvatarGroup` shows several people in little room. Past `max`, the rest is a number, which screen readers hear in words. An `Avatar`
whose picture cannot be loaded shows the letters, and `square` is for a team or a project.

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

## Numbers that matter

`Stat` shows one number with its name and how it changed. Write `value` in the form of the reader's country. The arrow of `trend`
is not read, so `change` says the direction in words. Up is not always good: `tone` says whether the change is good or bad.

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

## What happened, and when

`Timeline` is an ordered list of what happened, along a line. `tone` and `icon` are for the eye, so the `title` says the same in
words. `RelativeTime` writes a moment as its distance from now, in the words of the language, and shows the exact time when it is
pointed at. With `now` it counts from that moment, and a server writes the same as the browser; without it, it follows the clock.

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

## Words that were searched for

`Highlight` marks the words of a search in a text. Upper and lower case are the same.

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
