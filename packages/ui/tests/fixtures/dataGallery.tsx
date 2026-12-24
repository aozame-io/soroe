/** @jsxImportSource #jsx */
/** The components for a lot of things: a table, a tree and a long list, with what they report. */
import {
  ColorPicker,
  DataGrid,
  DataTable,
  DropZone,
  SortableList,
  Table,
  Tree,
  VirtualList,
  type Column,
  type GridColumn,
  type Sort,
} from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

type Row = { id: string; name: string; count: number };
const APPLE: Row = { id: 'a', name: 'Apple', count: 3 };
const BANANA: Row = { id: 'b', name: 'Banana', count: 5 };
const ROWS = [APPLE, BANANA];
const COLUMNS: Column<Row>[] = [
  { id: 'name', title: 'Name', sortable: true, cell: ({ name }) => name },
  { id: 'count', title: 'Count', end: true, cell: ({ count }) => String(count) },
];
/** Wider than a phone, with a name that is a sentence. */
const TASK = {
  id: 'task',
  name: '配送先を入れる前に合計の金額を見せるようにする',
  state: 'レビュー中です',
  owner: 'Aoi Tanaka',
  changed: '2026年12月24日',
};
type Task = typeof TASK;
const PARTS = ['name', 'state', 'owner', 'changed'] as const;
const TASK_COLUMNS: (Column<Task> & GridColumn<Task>)[] = PARTS.map((id) => ({
  id,
  title: id,
  nowrap: id !== 'name',
  value: (task) => task[id],
  cell: (task) =>
    id === 'name' ? task[id] : <span style={{ whiteSpace: 'nowrap' }}>{task[id]}</span>,
}));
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
    const [color, setColor] = useState('#808080');
    const [files, setFiles] = useState<string[]>([]);
    const [order, setOrder] = useState(TREE);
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
        <ColorPicker
          label="Accent"
          partLabels={{ h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' }}
          value={color}
          onChange={setColor}
        />
        <DropZone
          title="Pictures here"
          accept="image/*"
          multiple
          onFiles={(added) => setFiles(added.map(({ name }) => name))}
          onRefuse={(refused) => setFiles(refused.map(({ name }) => `not ${name}`))}
        />
        <SortableList
          label="Order"
          items={order}
          onOrder={setOrder}
          moveLabel={(title) => `Move ${title}`}
          upLabel="Up"
          downLabel="Down"
          movedText={(title, place) => `${title} ${String(place)}`}
        />
        <div id="tasks">
          <Table label="Tasks">
            <thead>
              <tr>
                {PARTS.map((id) => (
                  <th key={id} scope="col">
                    {id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{TASK.name}</th>
                <td>{TASK.state}</td>
                <td>{TASK.owner}</td>
                <td>
                  <button type="button">{TASK.changed}</button>
                </td>
              </tr>
            </tbody>
          </Table>
          <DataTable
            label="Tasks to choose"
            columns={TASK_COLUMNS}
            rows={[TASK]}
            selected={['task']}
            onSelect={() => {}}
          />
          <DataGrid label="Tasks to edit" columns={TASK_COLUMNS} rows={[TASK]} onEdit={() => {}} />
        </div>
        <div id="short">
          <DataTable label="Numbers" columns={TASK_COLUMNS} rows={[{ ...TASK, name: '1040' }]} />
          <DataGrid
            label="Numbers to edit"
            columns={TASK_COLUMNS}
            rows={[{ ...TASK, name: '1040' }]}
            onEdit={() => {}}
          />
        </div>
        <output id="made">{JSON.stringify([color, files, order.map(({ title }) => title)])}</output>
        <output>{JSON.stringify([sort ?? null, rows, open, item ?? null])}</output>
      </section>
    );
  };
}
