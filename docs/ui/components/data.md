# Data

- Rows and columns: `Table`. To sort them, filter them or choose some: `DataTable`
- The facts about one thing: `DataList`
- Things inside of things: `Tree`
- Items below each other, also when they come part by part: `List`
- Thousands of rows: `VirtualList`
- A table to work in as in a spreadsheet: `DataGrid`
- An order that the user decides: `SortableList`, or [`DragArea`](./drag-and-drop.md) for elements of your own
- Cards that go from one column to another: `Board`
- Short words that belong to something: `Tags`
- A few things that happened: `Timeline`. Hundreds of them, by the hour or day: `EventTimeline`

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

`DataTable` takes the rows as data. Give a column a `value`, and the table sorts and filters the rows by it:

```tsx file=src/Orders.tsx live
import { Badge, DataTable, Empty, type Column } from '@soroe/ui/react';
import { useState } from 'react';

type Order = { id: string; customer: string; total: number; paid: boolean; day: string };

const ORDERS: Order[] = [
  { id: '1040', customer: 'Aoi Tanaka', total: 48, paid: true, day: '2026-12-18' },
  { id: '1041', customer: 'Ben Okafor', total: 12, paid: false, day: '2026-12-20' },
  { id: '1042', customer: 'Chloé Martin', total: 96, paid: true, day: '2026-12-22' },
];

const COLUMNS: Column<Order>[] = [
  {
    id: 'customer',
    title: 'Customer',
    sortable: true,
    filter: 'text',
    value: ({ customer }) => customer,
    cell: ({ customer }) => customer,
  },
  {
    id: 'total',
    title: 'Total',
    sortable: true,
    filter: 'number',
    end: true,
    value: ({ total }) => total,
    cell: ({ total }) => `$${total}`,
  },
  {
    id: 'paid',
    title: 'State',
    filter: [
      { id: 'paid', title: 'Paid' },
      { id: 'waiting', title: 'Waiting' },
    ],
    value: ({ paid }) => (paid ? 'paid' : 'waiting'),
    cell: ({ paid }) => (
      <Badge tone={paid ? 'success' : 'warning'}>{paid ? 'Paid' : 'Waiting'}</Badge>
    ),
  },
  {
    id: 'day',
    title: 'Ordered',
    sortable: true,
    filter: 'date',
    nowrap: true,
    value: ({ day }) => day,
    cell: ({ day }) => day,
  },
];

export default function Orders() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <DataTable
      label="Orders"
      columns={COLUMNS}
      rows={ORDERS}
      defaultSort={{ column: 'customer', direction: 'ascending' }}
      selected={selected}
      onSelect={setSelected}
      selectLabel={({ customer }) => `Choose the order of ${customer}`}
      empty={<Empty>No orders yet.</Empty>}
    />
  );
}
```

### Sorting and filtering

`sortable` turns the title of a column into a button that sorts by it. `filter` puts a button beside the title that opens the filter of the column:

| `filter`          | What the user gives                   | `value` of the column                    |
| ----------------- | ------------------------------------- | ---------------------------------------- |
| `'text'`          | Words. A row needs all of them        | A text                                   |
| `'number'`        | A minimum, a maximum, or both         | A number                                 |
| `'date'`          | A first day, a last day, or both      | A day as `2026-12-22`, a time may follow |
| `'select'`        | Some of the values that the rows have | A text                                   |
| `[{ id, title }]` | Some of the choices that you name     | The `id` of a choice                     |

The table goes by these rules:

- Numbers are sorted by their amount. Text is sorted in the order of the language, and `file2` comes before `file10`
- Rows that are equal keep the order you gave them. Rows without a value come last in both directions
- The ends of a range count: a minimum of 3 shows 3
- A text filter does not mind capitals, full and half width, accents, or hiragana and katakana
- A row is shown when it passes the filters of all columns. Below the table is how many rows are left, and a button that clears the filters. Screen readers hear the count and the new order
- Choosing all rows takes the rows that are shown. What is chosen stays chosen while a filter hides it

The language of the order is `locale`, else that of the provider. Japanese names in kanji are not sorted by how they are read: when that order matters, give `value` the reading in kana and show the name in `cell`.

The table keeps the order and the filters that the user asks for. Start them with `defaultSort` and `defaultFilters`. To keep them yourself, for a link that can be shared or for a saved view, pass `sort` and `filters` and listen to `onSort` and `onFilter`.

### When your server sorts and filters

With pages or thousands of rows, the table has only some of them, and cannot sort or filter them. Leave `value` out: the table then shows `rows` as you give them, and tells you what the user asks for.

```tsx file=src/ServerOrders.tsx
import { DataTable, type Column, type Filters, type Sort } from '@soroe/ui/react';
import { useState } from 'react';

type Order = { id: string; customer: string; total: number };

const COLUMNS: Column<Order>[] = [
  {
    id: 'customer',
    title: 'Customer',
    sortable: true,
    filter: 'text',
    cell: ({ customer }) => customer,
  },
  {
    id: 'total',
    title: 'Total',
    sortable: true,
    filter: 'number',
    end: true,
    cell: ({ total }) => `$${total}`,
  },
];

type Props = { load: (sort: Sort | null, filters: Filters) => Order[] };

export default function ServerOrders({ load }: Props) {
  const [sort, setSort] = useState<Sort | null>(null);
  const [filters, setFilters] = useState<Filters>({});
  return (
    <DataTable
      label="Orders"
      columns={COLUMNS}
      rows={load(sort, filters)}
      sort={sort}
      onSort={setSort}
      filters={filters}
      onFilter={setFilters}
    />
  );
}
```

`sortRows` and `filterRows` are the same rules as functions, for rows that are shown by something else, such as a `DataGrid` or a list.

With `onSelect`, always give the checkbox of each row a name with `selectLabel`. Rows that were chosen on another page
stay in `selected`.

Give a column `nowrap` when its values are short and must stay on one line, such as dates and amounts. The table scrolls sideways when there is no room.

### Tables on a phone

In a window of up to 760px, the column that names the rows does not get narrower than 10 characters (`10em`), and it stays in sight while the other columns scroll sideways. `Table`, `DataTable` and `DataGrid` do this by themselves.

- In `Table`, the column is the first one, when its cells are `<th scope="row">`. In a table with merged cells (`rowSpan`, `colSpan`) it is as wide, but does not stay
- When all names are short, such as numbers of orders, the column of a `DataTable` or a `DataGrid` is only as wide as they need. That of a `Table` keeps the 10 characters: to make it narrower, give its `<th>` `style={{ minWidth: 0 }}`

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

### Folders that are fetched when they are opened

`onExpand` gets the id of the folder that was opened, so its content can be fetched then. A folder that was not fetched yet
has `children: []`, or it could not be opened. While its content is on its way, give the item `loading`, and when it did not come, `error`.
The words show inside the open folder, below what is already there.

```tsx file=src/Storage.tsx live
import { Tree, type TreeItem } from '@soroe/ui/react';
import { useState } from 'react';

// In your app: a request to your server
const fetchFolder = (id: string): Promise<TreeItem[]> =>
  new Promise((resolve, reject) => {
    const files = [{ id: `${id}/july`, title: 'july.pdf' }];
    setTimeout(() => (id === 'bills' ? reject(new Error('No answer')) : resolve(files)), 1000);
  });

export default function Storage() {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [folders, setFolders] = useState<TreeItem[]>([
    { id: 'reports', title: 'Reports', children: [] },
    { id: 'bills', title: 'Bills', children: [] },
  ]);
  const change = (id: string, to: Partial<TreeItem>) =>
    setFolders((all) => all.map((one) => (one.id === id ? { ...one, ...to } : one)));
  const load = async (id: string) => {
    change(id, { loading: true, error: undefined });
    try {
      change(id, { loading: false, children: await fetchFolder(id) });
    } catch {
      change(id, { loading: false, error: 'The folder could not be loaded.' });
    }
  };
  return (
    <Tree
      label="Files"
      items={folders}
      expanded={expanded}
      onExpand={(next, id) => {
        setExpanded(next);
        const folder = folders.find((one) => one.id === id);
        if (next.includes(id) && folder?.children?.length === 0) void load(id);
      }}
      onRetryItem={(id) => void load(id)}
    />
  );
}
```

The arrows reach the line with the `error`, and Enter on it calls `onRetryItem`. The focus goes back to the folder, because the line goes
away with the next try. `loading` and `error` of the `Tree` itself are for its first level.

## A list, and items that come part by part

`List` shows items of one kind below each other. Give it `onLoadMore`, and it asks for the next part when its end comes into sight:

```tsx file=src/OrderList.tsx
import { Empty, List } from '@soroe/ui/react';
import { useState } from 'react';

type Order = { id: string; customer: string };
type Page = { orders: Order[]; next: string | undefined };
type Props = { first: Page; load: (next: string) => Promise<Page> };

export default function OrderList({ first, load }: Props) {
  const [orders, setOrders] = useState(first.orders);
  const [next, setNext] = useState(first.next);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  async function more() {
    if (next === undefined || loading) return;
    setLoading(true);
    setError(undefined);
    try {
      const page = await load(next);
      setOrders((now) => [...now, ...page.orders]);
      setNext(page.next);
    } catch {
      setError('The orders did not load.');
    }
    setLoading(false);
  }

  return (
    <List
      label="Orders"
      items={orders}
      loading={loading}
      error={error}
      onRetry={more}
      onLoadMore={next === undefined ? undefined : more}
      noMore="No more orders"
      empty={<Empty>No orders yet.</Empty>}
    >
      {({ customer }) => customer}
    </List>
  );
}
```

`DataTable` and `VirtualList` take the same props:

| Prop         | What it is for                                                              |
| ------------ | --------------------------------------------------------------------------- |
| `onLoadMore` | There is more. Leave it out once the last part has come                     |
| `more`       | `'scroll'` asks at the end by itself, `'button'` shows a button to ask with |
| `loading`    | A part is on its way: `true`, or your own words for it                      |
| `error`      | Why a part did not come. With `onRetry` there is a button to try again      |
| `noMore`     | What to say at the end when there is no more                                |

The components go by these rules:

- The items that are there stay while a part loads, and when it fails. What is loading, or what went wrong, shows at the end
- With no items yet, `loading` shows the shape of some items, and `error` takes the place of `empty`
- A part that comes within a moment shows no spinner in between
- A part that does not fill the window is followed by the next one, until the window is full or there is no more
- Screen readers hear that more is loading, and how many items came

Loading by itself never lets the user reach what follows the list. When a footer or links follow, take `more="button"`: the button keeps the focus, so that the keyboard goes on from where it was.

Keep the items that have come outside the component that shows them, in the state of the page or in a cache. When the user comes back from an item, the list then has its length at once, and the browser puts it where it was scrolled to.

A table that has only a part of its rows cannot sort or filter them: [let your server do it](#when-your-server-sorts-and-filters), and start again from the first part when the order or a filter changes.

### Buttons in the rows

`actions` puts a button or a `Menu` at the end of each row. A long text wraps, and the buttons stay at the end. `SortableList` takes it too. Name the button after its row, so that a screen reader tells them apart.

```tsx file=src/Tasks.tsx live
import { TrashIcon } from '@soroe/icons/react';
import { IconButton, List } from '@soroe/ui/react';
import { useState } from 'react';

export default function Tasks() {
  const [tasks, setTasks] = useState([
    {
      id: 'a',
      title: 'Water the plants on the balcony, and those at the window of the kitchen too',
    },
    { id: 'b', title: 'Buy milk' },
  ]);
  return (
    <List
      label="Tasks"
      items={tasks}
      actions={({ id, title }) => (
        <IconButton
          icon={<TrashIcon />}
          label={`Delete ${title}`}
          onClick={() => setTasks(tasks.filter((task) => task.id !== id))}
        />
      )}
    >
      {({ title }) => title}
    </List>
  );
}
```

<!-- props: List -->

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

`size="l"` is for the one number that a page is about. `before` puts the number it was in front of it, smaller and paler, with an arrow
between them. `size` and `before` also work without each other. On a narrow screen the new number goes to the next line. Screen readers
hear "Before" and "Now" with the two numbers.

```tsx file=src/LeadTime.tsx live
import { Stat } from '@soroe/ui/react';

export default function LeadTime() {
  return (
    <Stat
      size="l"
      label="Time from the first commit to the release"
      before="3.6 hours"
      value="11.5 hours"
      change="Three times as long"
      tone="danger"
    />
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

## Many events {#many-events}

`EventTimeline` is for hundreds of events: a row stands for an hour, or for a day with `unit="day"`. The events of a row are dots side by
side, and a press on the row opens it and shows them in words. Hours or days in which nothing happened share one row.

```tsx file=src/ShopEvents.tsx live
import {
  EventTimeline,
  type EventKind,
  type EventPeriod,
  type TimelineEvent,
} from '@soroe/ui/react';

const kinds: EventKind[] = [
  { key: 'deploy', label: 'Deploy', tone: 'accent' },
  { key: 'alert', label: 'Alert', tone: 'danger' },
  { key: 'fix', label: 'Fixed', tone: 'success', shape: 'ring' },
];
const events: TimelineEvent[] = [
  { id: '1', at: '2026-12-22T08:05', title: 'Release 4.2 is out', kind: 'deploy' },
  { id: '2', at: '2026-12-22T09:38', title: 'Slow answers', kind: 'alert' },
  {
    id: '3',
    at: '2026-12-22T09:40',
    title: 'The shop does not answer',
    detail: 'All 12 servers.',
    kind: 'alert',
    size: 'l',
  },
  { id: '4', at: '2026-12-22T11:20', title: 'The shop answers', kind: 'fix', size: 'l' },
  { id: '5', at: '2026-12-22T17:45', title: 'Release 4.3 is out', kind: 'deploy' },
];
const periods: EventPeriod[] = [
  { id: 'outage', label: 'Outage', start: '2026-12-22T09:40', end: '2026-12-22T11:20' },
];

export default function ShopEvents() {
  return (
    <EventTimeline label="Events of the shop" events={events} kinds={kinds} periods={periods} />
  );
}
```

- `kinds` name the kinds of events and give them a color, and a dot or a `ring`. The names are above the rows and at each event of an
  open row. `size` makes a dot larger; say in `title` why it is
- `periods` are what went on for a while, such as an outage: a band beside the rows, with its name where it begins and where it ends.
  Periods at the same time stand side by side. Without `end` a period still goes on
- Times are what a clock on the wall shows, `2026-12-22T09:30`, without a time zone, as in `Schedule`. Turn them into the time of the
  reader, or of the place it is about, before you pass them
- A row draws up to 60 dots, the large ones first, and writes how many are left. The number at the end of the row and the open row
  have all of them
- `from` and `to` show quiet hours at the ends too. A row in which nothing happened does not open
- Pass the same arrays again while nothing in them changed, so that the rows are not worked out anew at each draw

<!-- props: EventTimeline TimelineEvent EventKind EventPeriod -->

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
