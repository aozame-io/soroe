/** @jsxImportSource #jsx */
import { XlsxViewer, type XlsxViewerProps } from '@soroe/office/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { inEnglish } from './language';
import { JAPANESE_WORKBOOK, longWorkbook, WORKBOOK } from './office/files';

// Made once: the viewer opens a file again when it is given other bytes
const LONG = longWorkbook();
const BROKEN = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

/**
 * Shows an Excel file inside the page, to read: its sheets with the values as Excel writes them, colors,
 * lines, merged cells and rows that stay in place.
 *
 * - It comes from `@soroe/office`, a package of its own beside `@soroe/ui`. It reads the file itself, in the browser
 * - Formulas show the result that was saved with the file; nothing is calculated
 * - Charts, pictures and colors that go by a rule are not shown. Below a sheet with charts or pictures the
 *   viewer says so
 * - The arrow keys go through the cells, and Ctrl+C or ⌘C copies the chosen ones
 */
const meta: Meta<XlsxViewerProps> = {
  title: 'Office/XlsxViewer',
  component: XlsxViewer,
  args: { src: WORKBOOK, label: 'Sales by shop' },
  argTypes: { src: { control: false } },
};
export default meta;

type Story = StoryObj<XlsxViewerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('$128,400')).toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: 'Staff' }));
    await waitFor(() => expect(canvas.getByText('Aiko')).toBeVisible());
  }),
};

/** With `download`, a button saves the file. A text is the name the file gets. */
export const Download: Story = { args: { download: 'sales.xlsx' } };

/** Days in the years of the Japanese eras, as the file asks for. */
export const Japanese: Story = { args: { src: JAPANESE_WORKBOOK, label: '売上' } };

/** Fifty thousand rows. Only the cells in sight are drawn. */
export const LongFile: Story = { args: { src: LONG, label: 'Orders of the year' } };

/** A file that is not from Excel. Trying again would fail in the same way, so there is no button for it. */
export const Failure: Story = {
  args: { src: BROKEN },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent(
        'This file is damaged, or it is of another kind.',
      ),
    );
  }),
};
