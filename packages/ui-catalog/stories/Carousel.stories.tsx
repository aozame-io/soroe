/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Card, Carousel, type CarouselProps, Heading, Image, Muted, Stack } from '@soroe/ui/preact';

import { inEnglish } from './language';
import { CACTUS, CUP, HILLS, HOUSES, SAILS } from './pictures';

const PICTURES = [
  { src: HILLS, alt: 'Green hills under a pale sun' },
  { src: SAILS, alt: 'Two sails on the sea at dusk' },
  { src: HOUSES, alt: 'A row of houses in three colors' },
];

/**
 * Slides side by side that are scrolled through.
 *
 * - A finger or the wheel moves it, and so do the buttons, the dots, and the arrow keys while the
 *   row has the focus
 * - Use it for a few things of the same kind. What everyone has to see does not belong on the
 *   second slide
 * - With `autoplay` there is a button that stops it. It waits while the pointer or the focus is in
 *   it, and does not start for people who asked their device for less motion
 */
const meta: Meta<CarouselProps> = {
  title: 'Components/Carousel',
  component: Carousel,
  args: {
    label: 'Places',
    slides: PICTURES.map(({ src, alt }) => <Image key={src} src={src} alt={alt} ratio={16 / 9} />),
  },
  argTypes: { slides: { control: false }, onIndexChange: { control: false } },
  decorators: [(Story) => <div style={{ maxWidth: '420px' }}>{Story()}</div>],
};
export default meta;

export const Default: StoryObj<CarouselProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const next = canvas.getByRole('button', { name: 'Next' });
    await expect(canvas.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled');
    await userEvent.click(next);
    await waitFor(() => expect(canvas.getByText('2 of 3')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Slide 3' }));
    await waitFor(() => expect(canvas.getByText('3 of 3')).toBeVisible());
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  }),
};

const PRODUCTS = [
  { name: 'House blend', price: '$12', src: CUP, alt: 'A cup of coffee from above' },
  { name: 'Desert roast', price: '$14', src: CACTUS, alt: 'A cactus in a pot' },
  { name: 'Harbor decaf', price: '$13', src: SAILS, alt: 'Two sails on the sea at dusk' },
  { name: 'Hill reserve', price: '$18', src: HILLS, alt: 'Green hills under a pale sun' },
];

/** `perView` shows several side by side. The buttons move by one. */
export const SideBySide: StoryObj<CarouselProps> = {
  args: {
    label: 'Products',
    perView: 2,
    slides: PRODUCTS.map(({ name, price, src, alt }) => (
      <Card key={name}>
        <Stack gap="s">
          <Image src={src} alt={alt} ratio={4 / 3} />
          <Heading level={3}>{name}</Heading>
          <Muted>{price}</Muted>
        </Stack>
      </Card>
    )),
  },
};

/** With `autoplay` it goes on every few seconds, and the first button stops it. */
export const Autoplay: StoryObj<CarouselProps> = {
  args: { autoplay: 4 },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Stop the slides' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Start the slides' })).toBeVisible(),
    );
  }),
};
