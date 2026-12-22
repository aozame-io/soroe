/** @jsxImportSource #jsx */
/** The components for a lot of things: a table, a tree and a long list, with what they report. */
import { DataTable, Tree, VirtualList, type Column, type Sort } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

type Row = { id: string; name: string; count: number };
const APPLE: Row = { id: 'a', name: 'Apple', count: 3 };
const BANANA: Row = { id: 'b', name: 'Banana', count: 5 };
const ROWS = [APPLE, BANANA];
const COLUMNS: Column<Row>[] = [
  { id: 'name', title: 'Name', sortable: true, cell: ({ name }) => name },
  { id: 'count', title: 'Count', end: true, cell: ({ count }) => String(count) },
];
const TREE = [
  { id: 'fruit', title: 'Fruit', children: ROWS.map(({ id, name }) => ({ id, title: name })) },
  { id: 'nuts', title: 'Nuts', children: [] },
];
const LINES = Array.from({ length: 1000 }, (_, i) => ({ id: `line-${String(i + 1)}` }));

export function createDataGallery(useState: UseState) {
  return function DataGallery() {
    const [sort, setSort] = useState<Sort | undefined>(undefined);
    const [rows, setRows] = useState<string[]>([]);
    const [open, setOpen] = useState<string[]>([]);
    const [item, setItem] = useState<string | undefined>(undefined);
    return (
      <section id="data">
        <DataTable
          label="Fruits"
          columns={COLUMNS}
          rows={sort?.direction === 'descending' ? [BANANA, APPLE] : ROWS}
          sort={sort}
          onSort={setSort}
          selected={rows}
          onSelect={setRows}
          selectAllLabel="Choose all"
          selectLabel={({ name }) => `Choose ${name}`}
        />
        <Tree
          label="Food"
          items={TREE}
          expanded={open}
          onExpand={setOpen}
          selected={item}
          onSelect={setItem}
        />
        <VirtualList label="Lines" items={LINES} itemHeight={20} height={100}>
          {({ id }) => <button type="button">{id}</button>}
        </VirtualList>
        <output>{JSON.stringify([sort ?? null, rows, open, item ?? null])}</output>
      </section>
    );
  };
}
