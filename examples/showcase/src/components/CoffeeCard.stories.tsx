import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { coffees } from '../lib/shop';
import { CoffeeCard } from './CoffeeCard';

const [sunrise, harbor, midnight, meadow] = coffees;
if (!sunrise || !harbor || !midnight || !meadow) throw new Error('four coffees are needed');

const meta = {
  title: 'Components/CoffeeCard',
  component: CoffeeCard,
  tags: ['status:review'],
  args: { coffee: sunrise, onAdd: fn() },
  parameters: {
    tools: ['locale', 'inspect'],
    devtools: { disable: false },
    tryThis: {
      feature: 'Objects as controls, and generated docs',
      steps: [
        'Controls: edit the coffee as a tree, for example its price or color. The pencil shows it as JSON.',
        'Press I, then hover the card: fonts, colors and contrast of each element.',
        'Docs, above the stories: the page is made from the types and comments in the code.',
        'Code: the source of the story you see, with your values in it.',
      ],
      docs: 'writing-docs/autodocs',
    },
  },
} satisfies Meta<typeof CoffeeCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SoldOut: Story = { args: { coffee: meadow } };
export const InJapanese: Story = { args: { coffee: midnight }, globals: { locale: 'ja' } };
export const RightToLeft: Story = { args: { coffee: harbor }, globals: { locale: 'ar' } };
export const AddsToCart: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onAdd).toHaveBeenCalledWith('sunrise');
  },
};
