/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Badge,
  DataTable,
  Empty,
  type Column,
  type DataTableProps,
  type Sort,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type File = { id: string; name: string; size: number; state: 'Pass' | 'Fail' };
const FILES: File[] = [
  { id: 'button', name: 'Button.tsx', size: 1204, state: 'Pass' },
  { id: 'dialog', name: 'Dialog.tsx', size: 3560, state: 'Fail' },
  { id: 'accordion', name: 'Accordion.tsx', size: 980, state: 'Pass' },
];
const COLUMNS: Column<File>[] = [
  { id: 'name', title: 'Name', sortable: true, cell: (file) => file.name },
  { id: 'size', title: 'Bytes', sortable: true, end: true, cell: (file) => String(file.size) },
  {
    id: 'state',
    title: 'State',
    cell: ({ state }) => <Badge tone={state === 'Pass' ? 'success' : 'danger'}>{state}</Badge>,
  },
];
type Args = DataTableProps<File>;

/**
 * A table whose rows can be sorted and selected. To only show data, use `Table`.
 *
 * - Your app or server does the sorting: pass `rows` in their order
 * - The first column names the row. Align numbers to the end with `end`
 * - With pages, what was selected on another page stays selected
 */
const meta: Meta<Args> = {
  title: 'Components/DataTable',
  component: DataTable,
  args: { label: 'Files', columns: COLUMNS, rows: FILES },
  argTypes: { columns: { control: false }, rows: { control: false } },
};
export default meta;

function Files(props: Args) {
  const [sort, setSort] = useState<Sort>({ column: 'name', direction: 'ascending' });
  const [selected, setSelected] = useState<string[]>([]);
  const rows = props.rows.toSorted((a, b) => {
    const order = sort.column === 'size' ? a.size - b.size : a.name.localeCompare(b.name);
    return sort.direction === 'ascending' ? order : -order;
  });
  return (
    <DataTable
      {...props}
      rows={rows}
      sort={sort}
      onSort={setSort}
      selected={selected}
      onSelect={setSelected}
      selectLabel={({ name }) => `Choose ${name}`}
    />
  );
}

export const Default: StoryObj<Args> = {
  render: (args) => <Files {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const names = () => canvas.getAllByRole('rowheader').map((el) => el.textContent);
    await expect(names()).toEqual(['Accordion.tsx', 'Button.tsx', 'Dialog.tsx']);
    await userEvent.click(canvas.getByRole('button', { name: 'Bytes' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Bytes' }));
    await waitFor(() => expect(names()).toEqual(['Dialog.tsx', 'Button.tsx', 'Accordion.tsx']));
    await expect(canvas.getByRole('columnheader', { name: 'Bytes' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Choose Button.tsx' }));
    const all = canvas.getByRole('checkbox', { name: 'Choose all' });
    await waitFor(() => expect(all).toBePartiallyChecked());
  }),
};
export const NoRows: StoryObj<Args> = {
  args: { rows: [], empty: <Empty>No files yet</Empty> },
};
