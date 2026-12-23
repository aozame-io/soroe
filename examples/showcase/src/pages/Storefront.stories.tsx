import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { coffees } from '../lib/shop';
import { Storefront } from './Storefront';

const meta = {
  title: 'Pages/Storefront',
  component: Storefront,
  tags: ['status:ready'],
  args: { coffees, onAdd: fn() },
  parameters: {
    tools: ['themes', 'locale'],
    layout: 'fullscreen',
    tryThis: {
      feature: 'Themes, languages and screen sizes',
      steps: [
        'Theme menu: Indigo, Forest or Sunset.',
        'Sun / moon button: the catalog and the shop turn dark together.',
        'Locale menu: Japanese, Chinese, or Arabic, which also turns the page right to left.',
        'Viewport menu: look at it on a phone, or choose Custom size and drag the edges.',
      ],
      docs: 'essentials/themes',
    },
  },
} satisfies Meta<typeof Storefront>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Japanese: Story = { globals: { locale: 'ja' } };
export const ArabicRightToLeft: Story = { globals: { locale: 'ar' } };
export const Phone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  parameters: {
    tryThis: {
      feature: 'In a device, from any side',
      steps: [
        'Device button above the canvas: puts the shop in a phone.',
        'With the frame on, turn the device by dragging, or pick an angle. The shop keeps working.',
        'Open Default to choose real devices, from phones to monitors, in the Viewport menu.',
      ],
      docs: 'essentials/viewport',
    },
  },
};
export const FilterAndAdd: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ args, canvas, step, userEvent }) => {
    await step('Show the dark roasts only', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Dark' }));
      await expect(canvas.getAllByRole('article')).toHaveLength(1);
    });
    await step('Add one to the cart', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Add to cart' }));
      await expect(args.onAdd).toHaveBeenCalledWith('midnight');
      await expect(canvas.getByRole('status')).toHaveTextContent('Cart (1)');
    });
  },
};
