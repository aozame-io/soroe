/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { SheetView, type SheetViewProps } from '@soroe/ui/preact';

type Props = SheetViewProps;

const text = (row: number, column: number): string =>
  column === 0 ? `Item ${String(row + 1)}` : String((row + 1) * column);

/**
 * The table of `CsvViewer` alone, for rows that come from elsewhere: a spreadsheet, a database.
 *
 * - `rows` are the texts, or how many rows there are and a function that gives the text of a cell
 * - `frozen` rows and columns stay in sight, `merges` are cells that are one, and a height or a width
 *   of 0 hides a row or a column
 * - `cell` draws what is in a cell, and `cellStyle` gives it colors and lines. Keep the functions the
 *   same while nothing changes
 * - Its cells are only read. To change them use `DataGrid`, for a short list of things `DataTable`
 */
const meta: Meta<Props> = {
  title: 'Components/SheetView',
  component: SheetView,
  args: {
    label: 'Numbers',
    columns: Array.from({ length: 100 }, (_, i) => ({
      id: String(i),
      title: i === 0 ? 'Name' : `× ${String(i)}`,
      end: i > 0,
      width: i === 0 ? 140 : 80,
    })),
    rows: { count: 100_000, text },
    frozen: { columns: 1 },
  },
  argTypes: { columns: { control: false }, rows: { control: false } },
};
export default meta;

export const Default: StoryObj<Props> = {};

const PLAN = [
  ['Opening week', '', '', ''],
  ['Day', 'Morning', 'Afternoon', 'Who'],
  ['Monday', 'Shelves come', '', 'Aoi'],
  ['Tuesday', 'Paint the wall', 'Hang the sign', 'Ben'],
  ['Wednesday', 'Closed, the paint has to dry before anything can stand at the wall', '', ''],
];

/** Merged cells, colors of its own, and rows of different heights. The paper stays light in the dark. */
export const AsOnPaper: StoryObj<Props> = {
  args: {
    label: 'Opening week',
    paper: true,
    columns: ['A', 'B', 'C', 'D'].map((title) => ({ id: title, title, width: 140 })),
    rows: PLAN,
    frozen: { rows: 2 },
    rowHeight: (row) => [40, 28, 28, 28, 64][row] ?? 28,
    merges: [
      { row: 0, column: 0, rows: 1, columns: 4 },
      { row: 2, column: 1, rows: 1, columns: 2 },
      { row: 4, column: 1, rows: 1, columns: 3 },
    ],
    cellStyle: (row) =>
      row === 0
        ? { background: '#1c56ad', color: '#fff', justifyContent: 'center' }
        : row === 1
          ? { background: '#dfe8f6', fontWeight: '600' }
          : undefined,
    cell: (own) => <span>{own}</span>,
  },
};
