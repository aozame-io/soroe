/** @jsxImportSource #jsx */
import { XlsxViewer, type XlsxPlace, type XlsxViewerProps } from '@soroe/office/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import type { CommentThread } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { JAPANESE_WORKBOOK, longWorkbook, WORKBOOK } from './office/files';
import { useKept } from './sampleComments';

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

const THREADS: CommentThread<XlsxPlace>[] = [
  {
    id: 'loss',
    place: {
      sheet: 'Sales',
      cell: 'C6',
      quote: { text: '-$4,200', before: 'Riverside\tMar 9, 2026\t', after: '\t-11.50%\t' },
    },
    entries: [
      {
        id: 'loss-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: '@Aoi Tanaka is the rent in this?',
      },
      {
        id: 'loss-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'Yes, for all three months.',
      },
    ],
  },
  {
    id: 'staff',
    place: { sheet: 'Staff', cell: 'A2' },
    entries: [
      {
        id: 'staff-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'Please add the new people.',
      },
    ],
  },
  {
    id: 'gone',
    place: {
      sheet: 'Sales',
      cell: 'C4',
      quote: { text: '$95,000', before: 'Station\tJan 12, 2026\t', after: '\t8.10%\t' },
    },
    entries: [
      {
        id: 'gone-1',
        name: 'Grace Hopper',
        date: '2026-12-20T09:30:00Z',
        text: 'This does not match the till.',
      },
    ],
  },
];

function Commented(props: XlsxViewerProps) {
  return <XlsxViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, cells can be commented on: choose one and press the button below the table, or press the
 * plus in the list. The app keeps the comments. In a newer file a comment goes with its row, and one whose
 * value was changed stays in the list, which says so.
 */
export const WithComments: Story = {
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const pin = await canvas.findByRole('button', { name: /^Comment by Ada Lovelace/u });
    await userEvent.click(pin);
    const list = canvas.getByRole('region', { name: 'Comments' });
    // The comment was on C6, and a row was put before it since
    await waitFor(() => expect(list).toHaveTextContent('Sales!C7'));
    await expect(list).toHaveTextContent('What this was about is no longer in the file.');
  }),
};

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
