/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { CsvViewer, type CsvViewerProps } from '@soroe/ui/preact';

import { inEnglish } from './language';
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
