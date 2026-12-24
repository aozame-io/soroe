/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor, within } from '@soroe/soroe/test';
import {
  FontViewer,
  type CommentThread,
  type FontPlace,
  type FontViewerProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';
import { useKept } from './sampleComments';

/**
 * A look into a font: a text to write over in several sizes, every character it has, and what it says
 * of itself, such as its license.
 *
 * - It takes TrueType, OpenType, WOFF and WOFF2, by an address or as bytes
 * - A variable font gets a slider for each axis, and the list of its named styles
 * - Characters that the font does not have are named below the text. Another font draws those
 * - The font is used in the viewer alone, not on the rest of the page
 * - Chrome does not unpack a WOFF2 for a page. There it shows the sample only, unless you give `unpack`
 */
const meta: Meta<FontViewerProps> = {
  title: 'Components/FontViewer',
  component: FontViewer,
  args: { src: 'fonts/geist.woff' },
  argTypes: { src: { control: false }, unpack: { control: false } },
};
export default meta;

type Story = StoryObj<FontViewerProps>;

/** A variable font: its weight goes from 400 to 700. */
export const Default: Story = {
  args: { sample: 'The quick brown fox jumps over the lazy dog. 0123456789' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const text = await canvas.findByRole('textbox', { name: 'Sample text' });
    await expect(canvas.getByRole('region', { name: 'Geist' })).toBeVisible();
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Style' }), 'Bold');
    await expect(canvas.getByRole('slider', { name: 'Weight' })).toHaveValue('700');
    await userEvent.type(text, ' あ');
    await expect(canvas.getByRole('status')).toHaveTextContent('Not in this font: あ');
  }),
};

/** All that the font can draw, by script. A press on one shows it large, with its code. */
export const Characters: Story = {
  args: { src: 'pdfjs/standard_fonts/LiberationSans-Regular.ttf' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Characters' }));
    const find = canvas.getByRole('searchbox', { name: 'Character or code' });
    await userEvent.type(find, 'U+03A9');
    await userEvent.click(canvas.getByRole('button', { name: 'Ω U+03A9' }));
    await expect(canvas.getByText('&#x3a9;')).toBeVisible();
    await userEvent.clear(find);
    await waitFor(() => expect(canvas.getByRole('button', { name: 'A U+0041' })).toBeVisible());
  }),
};

/** What the font says of itself: who made it, and what one may do with it. */
export const Details: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Details' }));
    await expect(canvas.getByRole('link', { name: 'https://openfontlicense.org' })).toBeVisible();
  }),
};

const THREADS: CommentThread<FontPlace>[] = [
  {
    id: 'q',
    place: { character: 'Q' },
    entries: [
      {
        id: 'q-1',
        name: 'Ada Lovelace',
        date: '2026-12-22T10:00:00Z',
        text: 'The tail touches the line below in our headings.',
      },
      {
        id: 'q-2',
        name: 'Aoi Tanaka',
        mine: true,
        date: '2026-12-23T08:00:00Z',
        text: 'With more space between the lines it does not.',
      },
    ],
  },
  {
    id: 'whole',
    place: {},
    entries: [
      {
        id: 'whole-1',
        name: 'Grace Hopper',
        date: '2026-12-23T09:30:00Z',
        text: 'Do we have the license for the app too, or only for the site?',
      },
    ],
  },
  {
    id: 'kana',
    place: { character: 'あ' },
    entries: [
      {
        id: 'kana-1',
        name: 'Grace Hopper',
        date: '2026-12-20T09:30:00Z',
        text: 'Is Japanese going to stay in?',
      },
    ],
  },
];

function Commented(props: FontViewerProps) {
  return <FontViewer {...props} comments={useKept(THREADS)} />;
}

/**
 * With `comments`, the font and each of its characters can be commented on: choose a character and press
 * `Comment` below it. In the sample and the details, the plus in the list is for the font as a whole. The app
 * keeps the comments. One on a character that a newer font no longer has stays in the list, which says so.
 */
export const WithComments: Story = {
  render: (args) => <Commented {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '3 open comments' }));
    const list = canvas.getByRole('region', { name: 'Comments' });
    await expect(list).toHaveTextContent('Whole font');
    await expect(list).toHaveTextContent('What this was about is no longer in the file.');
    await userEvent.click(within(list).getByRole('button', { name: /Q U\+0051/u }));
    const cell = await canvas.findByRole('button', { name: 'Q U+0051, 1 open comment' });
    await waitFor(() => expect(cell).toHaveAttribute('aria-pressed', 'true'));
    await userEvent.click(canvas.getByRole('button', { name: 'R U+0052' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Comment on R U+0052' }));
    const field = await canvas.findByRole('textbox', { name: 'New comment' });
    await waitFor(() => expect(field).toHaveFocus());
  }),
};

/** A file that is no font, whatever its name says. */
export const Failure: Story = {
  args: { src: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]) },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent(
        'This file is not a font, or it is damaged.',
      ),
    );
  }),
};
