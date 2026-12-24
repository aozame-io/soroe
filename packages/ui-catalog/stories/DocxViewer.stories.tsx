/** @jsxImportSource #jsx */
import { DocxViewer, type DocxPlace, type DocxViewerProps } from '@soroe/office/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import type { CommentThread } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { DOCUMENT, JAPANESE_DOCUMENT } from './office/files';
import { useKept } from './sampleComments';

// Made once: the viewer opens a file again when it is given other bytes
const BROKEN = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

/**
 * Shows a Word file inside the page, to read: its headings, text, lists, tables, pictures and notes, on
 * one long sheet that is as wide as there is room.
 *
 * - It comes from `@soroe/office`, a package of its own beside `@soroe/ui`. It reads the file itself, in the browser
 * - It is not a copy of the printed pages: lines and pages end elsewhere than in Word, and headers and
 *   footers are left out
 * - Say in `label` what the file is. Headings, lists and tables are real ones, so a screen reader can go by them
 * - Macros never run, and nothing outside the file is fetched
 */
const meta: Meta<DocxViewerProps> = {
  title: 'Office/DocxViewer',
  component: DocxViewer,
  args: { src: DOCUMENT, label: 'Shops in the first quarter' },
  argTypes: { src: { control: false } },
};
export default meta;

type Story = StoryObj<DocxViewerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { name: 'Shops in the first quarter' }),
    ).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Note 1' })).toBeVisible();
  }),
};

/** With `download`, a button saves the file. A text is the name the file gets. */
export const Download: Story = { args: { download: 'shops.docx' } };

/** Numbers as Japanese contracts have them, and readings over the characters. */
export const Japanese: Story = { args: { src: JAPANESE_DOCUMENT, label: '会員規約' } };

const THREADS: CommentThread<DocxPlace>[] = [
  {
    id: 'sales',
    place: { block: 2, quote: { text: 'three of five shops', before: 'Sales went up in ' } },
    entries: [
      {
        id: 'sales-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: '@Aoi Tanaka which two did not?',
      },
      {
        id: 'sales-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'Old Town and Riverside.',
      },
    ],
  },
  {
    id: 'picture',
    place: { block: 7 },
    entries: [
      {
        id: 'picture-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'A newer photo would be good here.',
      },
    ],
  },
  {
    id: 'gone',
    place: { block: 14, quote: { text: '$40,000', before: 'The budget is ', after: '.' } },
    entries: [
      {
        id: 'gone-1',
        name: 'Grace Hopper',
        date: '2026-12-20T09:30:00Z',
        text: 'That will not be enough for the roof.',
      },
    ],
  },
];

function Commented(props: DocxViewerProps) {
  return <DocxViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, words and whole paragraphs can be commented on. Select text and press `Comment`, or press
 * the plus in the list. The app keeps the comments. In a newer file the words are looked for again, and a
 * comment whose words are gone stays in the list, which says so.
 */
export const WithComments: Story = {
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const pin = await canvas.findByRole('button', { name: /^Comment by Ada Lovelace/u });
    await userEvent.click(pin);
    const list = canvas.getByRole('region', { name: 'Comments' });
    await waitFor(() => expect(list).toHaveTextContent('Old Town and Riverside.'));
    await waitFor(() =>
      expect(list).toHaveTextContent('What this was about is no longer in the file.'),
    );
  }),
};

/** A file that is not from Word. Trying again would fail in the same way, so there is no button for it. */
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
