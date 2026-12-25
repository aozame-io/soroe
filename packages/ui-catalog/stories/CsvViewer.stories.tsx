/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  CsvViewer,
  type CommentThread,
  type CsvPlace,
  type CsvViewerProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';
import { useKept } from './sampleComments';
import { LARGE_CSV, STOCK_CSV } from './viewers/data';

type Props = CsvViewerProps;

/**
 * A CSV or TSV file as a spreadsheet shows it. The file is only read.
 *
 * - A press on the head of a column sorts by it, and a second press turns the order. A column of
 *   numbers is sorted by their amount. The numbers in front of the rows stay those of the file
 * - The search keeps the rows that have all the words in them
 * - The arrows go from cell to cell, and Shift chooses several. Ctrl+C copies them for a spreadsheet.
 *   The whole text of a cell shows below
 * - What is between the cells is told from the first rows. For a file without titles, give
 *   `header={false}`
 * - Only what is in sight is drawn, so hundreds of thousands of rows are fine
 */
const meta: Meta<Props> = {
  title: 'Components/CsvViewer',
  component: CsvViewer,
  args: { label: 'Stock', text: STOCK_CSV },
};
export default meta;

export const Default: StoryObj<Props> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('columnheader', { name: 'Price' }));
    const cells = () => canvas.getAllByRole('gridcell').map(({ textContent }) => textContent);
    await waitFor(() => expect(cells()[0]).toBe('Sugar'));
    await userEvent.type(canvas.getByRole('searchbox'), 'milk');
    await waitFor(() => expect(cells()[0]).toBe('Oat milk'));
    await expect(canvas.getByText('1 result')).toBeVisible();
    await userEvent.click(canvas.getByText(/^Opened, keep cold/u));
    await expect(canvas.getByRole('group', { name: 'Note 3' })).toHaveTextContent('three days');
  }),
};

/** 50,000 rows. */
export const ManyRows: StoryObj<Props> = {
  args: { label: 'Orders', text: LARGE_CSV },
  play: inEnglish(async ({ canvas, userEvent }) => {
    canvas.getByRole('grid').focus();
    await userEvent.keyboard('{ArrowDown}{Control>}{End}{/Control}');
    await waitFor(() => expect(canvas.getByRole('rowheader', { name: '50000' })).toBeVisible());
    await expect(canvas.getAllByRole('row').length).toBeLessThan(60);
  }),
};

/** The first row is data too: the columns are called as in a spreadsheet. */
export const WithoutTitles: StoryObj<Props> = {
  args: { label: 'Temperatures', text: '08:00;3.5\n12:00;9\n16:00;7.5\n', header: false },
};

const THREADS: CommentThread<CsvPlace>[] = [
  {
    id: 'milk',
    // It was in row 2 when it was written: the comment went with it
    place: { row: 2, column: 3, quote: { text: '0', before: 'Oat milk\tSold out\t' } },
    entries: [
      {
        id: 'milk-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: '@Aoi Tanaka when does the next box come?',
      },
      {
        id: 'milk-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'On Friday.',
      },
    ],
  },
  {
    id: 'price',
    place: { row: 0, column: 4, quote: { text: 'Price', before: 'Name\tState\tCount\t' } },
    entries: [
      {
        id: 'price-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'Is this with or without tax?',
      },
    ],
  },
  {
    id: 'tea',
    place: { row: 5, column: 1, quote: { text: 'Green tea', after: '\tOrdered\t0\t4.10' } },
    entries: [
      {
        id: 'tea-1',
        name: 'Grace Hopper',
        date: '2026-12-20T09:30:00Z',
        text: 'Nobody buys this one.',
      },
    ],
  },
];

function Commented(props: Props) {
  return <CsvViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, cells and titles can be commented on: choose one and press `Comment` below the table. The app
 * keeps the comments. In a newer file each is looked for again with its row, and one whose cell is gone stays in
 * the list, which says so.
 */
export const WithComments: StoryObj<Props> = {
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /^Comment by Ada Lovelace/u }));
    const list = canvas.getByRole('region', { name: 'Comments' });
    await waitFor(() => expect(list).toHaveTextContent('Count 3'));
    await expect(list).toHaveTextContent('What this was about is no longer in the file.');
    await userEvent.click(canvas.getByRole('gridcell', { name: 'Cups' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Comment on Name 5' }));
    const field = await canvas.findByRole('textbox', { name: 'New comment' });
    await waitFor(() => expect(field).toHaveFocus());
  }),
};
