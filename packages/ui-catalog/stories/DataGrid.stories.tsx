/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Badge, DataGrid, type DataGridProps, type GridColumn } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type Item = { id: string; name: string; state: string; count: string; price: string };
type Args = DataGridProps<Item>;

const STATES = [
  { id: 'stock', title: 'In stock' },
  { id: 'ordered', title: 'Ordered' },
  { id: 'out', title: 'Sold out' },
];
const TONES: Partial<Record<string, 'success' | 'accent' | 'danger'>> = {
  stock: 'success',
  ordered: 'accent',
  out: 'danger',
};
const stateOf = (id: string) => STATES.find((state) => state.id === id)?.title ?? id;

const COLUMNS: GridColumn<Item>[] = [
  { id: 'name', title: 'Name', value: ({ name }) => name, edit: 'text' },
  {
    id: 'state',
    title: 'State',
    value: ({ state }) => state,
    cell: ({ state }) => <Badge tone={TONES[state] ?? 'neutral'}>{stateOf(state)}</Badge>,
    edit: STATES,
  },
  { id: 'count', title: 'Count', value: ({ count }) => count, edit: 'number', end: true },
  { id: 'price', title: 'Price', value: ({ price }) => price, edit: 'number', end: true },
  {
    id: 'total',
    title: 'Total',
    value: ({ count, price }) => String(Number(count) * Number(price)),
    end: true,
  },
];
const ITEMS: Item[] = [
  { id: 'a', name: 'Coffee beans', state: 'stock', count: '12', price: '8' },
  { id: 'b', name: 'Paper filters', state: 'ordered', count: '0', price: '3' },
  { id: 'c', name: 'Milk', state: 'out', count: '0', price: '2' },
  { id: 'd', name: 'Sugar', state: 'stock', count: '30', price: '1' },
];

/**
 * A table to work in as in a spreadsheet.
 *
 * - The arrows go from cell to cell; Home and End to the ends of the row, with Ctrl to the first and
 *   the last cell
 * - Enter, F2, a double click, or simply typing edits a cell. Enter keeps the change and goes down,
 *   Tab goes on beside it, Escape drops it. Delete empties a cell
 * - A column says with `edit` how it is edited: as text, as a number, or as one of a few. Without it,
 *   its cells are only read, such as a total
 * - The values are texts. `onEdit` gets the new one: the app checks it and puts it into its rows
 */
const meta: Meta<Args> = {
  title: 'Components/DataGrid',
  component: DataGrid,
  args: { label: 'Stock', columns: COLUMNS, rows: ITEMS },
};
export default meta;

function Stock({ rows: first, ...props }: Args) {
  const [rows, setRows] = useState([...first]);
  return (
    <DataGrid
      {...props}
      rows={rows}
      onEdit={(row, column, value) => {
        // A count that is not a number is not kept
        if ((column === 'count' || column === 'price') && !/^\d+(?:\.\d+)?$/u.test(value)) return;
        const at = rows.findIndex(({ id }) => id === row.id);
        setRows(rows.with(at, { ...row, [column]: value }));
      }}
    />
  );
}

export const Default: StoryObj<Args> = {
  render: (args) => <Stock {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const cell = (name: string) => canvas.getByRole('gridcell', { name });
    await userEvent.click(cell('12'));
    await userEvent.keyboard('{Enter}');
    const field = await canvas.findByRole('textbox', { name: 'Count' });
    await userEvent.clear(field);
    await userEvent.type(field, '20{Enter}');
    await waitFor(() => expect(cell('160')).toBeVisible());
    // Enter went a row down: typing there starts with what is typed
    await userEvent.keyboard('5{Tab}');
    await waitFor(() => expect(cell('15')).toBeVisible());
    await waitFor(() => expect(cell('3')).toHaveFocus());
    await userEvent.keyboard('{Escape}{ArrowLeft}{ArrowLeft}{Enter}');
    await userEvent.selectOptions(await canvas.findByRole('combobox', { name: 'State' }), 'stock');
    await waitFor(() => expect(canvas.getAllByText('In stock')).toHaveLength(3));
  }),
};
