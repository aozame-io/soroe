/** @jsxImportSource #jsx */
import { PdfViewer, type PdfEngine, type PdfPlace, type PdfViewerProps } from '@soroe/pdf/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import type { CommentThread } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { useKept } from './sampleComments';
import { JAPANESE, LINKED, manyPages, REPORT, samplePdf } from './samplePdf';

// Made once: the viewer opens a file again when it is given other bytes
const FILES = {
  report: samplePdf(REPORT),
  japanese: samplePdf(JAPANESE),
  linked: samplePdf(LINKED),
  long: samplePdf(manyPages(500)),
  // The start of a PNG, under the name of a PDF
  broken: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
};

/** An engine that never answers: the file stays on its way. */
const WAITING: PdfEngine = {
  open: () => ({
    promise: new Promise(() => {
      // Nothing ever calls back
    }),
    cancel: () => undefined,
  }),
};

/**
 * Shows a PDF inside the page, in the look of the app: pages to scroll, turn and zoom, text to select
 * and copy, and a button that saves the file.
 *
 * - It comes from `@soroe/pdf`, a package of its own beside `@soroe/ui`. pdf.js reads the files: the app
 *   installs `pdfjs-dist` with it, and it is loaded when the first viewer appears
 * - Say in `label` what the file is. The text of the pages is real text, so a screen reader reads it
 * - Give it a height with `className`. Only the pages in sight are painted, so a long file is as light
 *   as a short one
 * - Scripts inside a PDF never run, and its forms cannot be filled in
 */
const meta: Meta<PdfViewerProps> = {
  title: 'PDF/PdfViewer',
  component: PdfViewer,
  args: {
    src: FILES.report,
    label: 'Quarterly report',
    assets: 'pdfjs/',
  },
  argTypes: {
    src: { control: false },
    engine: { control: false },
    zoom: { control: 'select', options: ['width', 'page', 0.5, 1, 1.5, 2] },
  },
};
export default meta;

type Story = StoryObj<PdfViewerProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('group', { name: 'Page 1' })).toBeVisible());
    // The bar follows a moment after the pages are there
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('1'));
    await expect(canvas.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  }),
};

/** With `download`, a button saves the file. A text is the name the file gets. */
export const Download: Story = { args: { download: 'report.pdf' } };

/** `zoom="page"` shows a whole page at a time; a number is a scale, where 1 is 100%. */
export const WholePage: Story = { args: { zoom: 'page' } };

/**
 * A Japanese file whose fonts are not inside it. It needs pdf.js's `cmaps/`, which `assets` points to,
 * and is drawn with a Japanese font of the reader's device.
 */
export const Japanese: Story = { args: { src: FILES.japanese, label: '四半期レポート' } };

/** Five hundred pages. The page number takes you anywhere at once. */
export const LongFile: Story = { args: { src: FILES.long, label: 'A long book', page: 250 } };

/**
 * The button at the start of the bar shows a column of small pictures of the pages; `thumbnails="open"`
 * shows it from the start. A press goes to the page, and the arrow keys go through the column.
 */
export const Thumbnails: Story = {
  args: { src: FILES.long, label: 'A long book', thumbnails: 'open' },
  play: inEnglish(async ({ canvas }) => {
    const pages = await canvas.findByRole('navigation', { name: 'Pages' });
    await waitFor(() => expect(pages.querySelector('canvas')).not.toBeNull());
    await expect(pages.querySelectorAll('button')).toHaveLength(500);
  }),
};

/**
 * The magnifying glass, or Ctrl+F and ⌘F inside the viewer, searches the whole file, also the pages
 * that are not painted. Enter goes to the next place and Shift+Enter to the one before.
 */
export const Search: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('1'));
    await userEvent.click(canvas.getByRole('button', { name: 'Find in the file' }));
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Text to find' }), 'report');
    await waitFor(() => expect(canvas.getByRole('search')).toHaveTextContent(/1 of \d+/u));
  }),
};

/**
 * The links of a file work: one to a page of the file goes there, one to a web or mail address opens
 * in another tab. Other kinds of address, and what a link would run, are left out. `links={false}`
 * leaves them all out.
 */
export const Links: Story = {
  args: { src: FILES.linked, label: 'Quarterly report' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('link', { name: 'Go to page 4' }));
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('4'));
    await expect(canvas.getByRole('link', { name: 'https://example.com/' })).toHaveAttribute(
      'target',
      '_blank',
    );
  }),
};

const THREADS: CommentThread<PdfPlace>[] = [
  {
    id: 'returns',
    place: { page: 1, quote: { text: 'Returns stayed below 6%', after: ' in every month.' } },
    entries: [
      {
        id: 'returns-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: '@Aoi Tanaka is this with or without the December sale?',
      },
      {
        id: 'returns-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'Without. I will add a note.',
      },
    ],
  },
  {
    id: 'blank',
    place: { page: 1, x: 0.62, y: 0.42 },
    entries: [
      {
        id: 'blank-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'A chart would fit here.',
      },
    ],
  },
  {
    id: 'gone',
    place: { page: 2, quote: { text: 'July: 640', before: 'June: 590' } },
    entries: [
      {
        id: 'gone-1',
        name: 'Grace Hopper',
        date: '2026-12-20T09:30:00Z',
        text: 'July is not over yet.',
      },
    ],
  },
];

function Commented(props: PdfViewerProps) {
  return <PdfViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, words, places and whole pages can be commented on. Select text and press `Comment`, or
 * press the plus in the list. The app keeps the comments. In a newer file the words are looked for again, and
 * a comment whose words are gone stays in the list, which says so.
 */
export const WithComments: Story = {
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const pin = await canvas.findByRole('button', { name: /^Comment by Ada Lovelace/u });
    await userEvent.click(pin);
    const list = canvas.getByRole('region', { name: 'Comments' });
    await waitFor(() => expect(list).toHaveTextContent('Without. I will add a note.'));
    await waitFor(() =>
      expect(list).toHaveTextContent('What this was about is no longer in the file.'),
    );
  }),
};

/** While the file is on its way. Nothing is shown in the first 0.3 seconds: a file that is there at once does not flash. */
export const Loading: Story = { args: { engine: WAITING } };

/** A file that is not a PDF, with a button to try again. */
export const Failure: Story = {
  args: { src: FILES.broken },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent(
        'This file is not a PDF, or it is damaged.',
      ),
    );
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
  }),
};
