import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { lowStock, onSale, shirt, soldOut, type Product } from '../../../shared/data';
import { productAdds } from '../../../shared/plays';
import ProductCard from './ProductCard.svelte';
import ProductGrid from './ProductGrid.svelte';

// Svelte component props aren't typed here (no svelte-check), so the stories name their args.
type Args = { product: Product; currency: string; onAddToCart: (id: string) => void };

const meta = {
  title: 'Commerce/ProductCard',
  component: ProductCard,
  args: { product: shirt, currency: 'USD', onAddToCart: fn() },
  argTypes: { currency: { control: 'select', options: ['USD', 'EUR', 'JPY'] } },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const OnSale: Story = { args: { product: onSale } };
export const SoldOut: Story = { args: { product: soldOut } };
export const LowStock: Story = { args: { product: lowStock, currency: 'EUR' } };
export const Grid: Story = {
  parameters: { layout: 'padded' },
  render: (args) => ({
    Component: ProductGrid,
    props: { currency: args.currency, onAddToCart: args.onAddToCart },
  }),
};
export const AddsToCart: Story = { play: productAdds };
