/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { FontViewer, type FontViewerProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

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
