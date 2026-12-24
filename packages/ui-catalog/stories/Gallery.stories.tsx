/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Gallery, type GalleryProps } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { CACTUS, CUP, HILLS, HOUSES, LIGHTHOUSE, SAILS } from './pictures';

/**
 * Pictures in a grid.
 *
 * - Every picture needs its own `alt`
 * - A press shows one large. From there the buttons, the left and right arrow keys or a finger turn
 *   to the others, and Escape or a press beside the picture closes
 * - `thumb` names a smaller file for the grid, so that the large ones load only when they are asked for
 */
const meta: Meta<GalleryProps> = {
  title: 'Components/Gallery',
  component: Gallery,
  args: {
    label: 'Photos of the trip',
    pictures: [
      { src: HILLS, alt: 'Green hills under a pale sun', caption: 'The first morning.' },
      { src: SAILS, alt: 'Two sails on the sea at dusk' },
      { src: LIGHTHOUSE, alt: 'A lighthouse at night', caption: 'The light at the cape.' },
      { src: HOUSES, alt: 'A row of houses in three colors' },
      { src: CUP, alt: 'A cup of coffee from above' },
      { src: CACTUS, alt: 'A cactus in a pot' },
    ],
  },
  argTypes: {
    pictures: { control: false },
    column: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
  decorators: [(Story) => <div style={{ maxWidth: '480px' }}>{Story()}</div>],
};
export default meta;

export const Default: StoryObj<GalleryProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const second = canvas.getByRole('button', { name: 'Two sails on the sea at dusk, Enlarge' });
    await userEvent.click(second);
    const dialog = canvas.getByRole('dialog', { name: 'Photos of the trip' });
    await waitFor(() => expect(dialog).toBeVisible());
    await waitFor(() => expect(canvas.getByText('2 of 6')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(canvas.getByText('3 of 6')).toBeVisible());
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await waitFor(() => expect(canvas.getByText('1 of 6')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
    await waitFor(() => expect(second).toHaveFocus());
  }),
};

/** `column` sets the least width of a picture, and `ratio` its shape. */
export const Shape: StoryObj<GalleryProps> = {
  args: { column: 'l', ratio: 16 / 9 },
};
