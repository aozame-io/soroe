import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { lowStock, onSale, products, shirt, soldOut } from '../../../shared/data';
import { productAdds } from '../../../shared/plays';
import { h } from '../dom';
import { ProductCard } from './ProductCard';

const meta = {
  title: 'Commerce/ProductCard',
  component: ProductCard,
  args: { product: shirt, currency: 'USD', onAddToCart: fn() },
  argTypes: { currency: { control: 'select', options: ['USD', 'EUR', 'JPY'] } },
} satisfies Meta<typeof ProductCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OnSale: Story = { args: { product: onSale } };
export const SoldOut: Story = { args: { product: soldOut } };
export const LowStock: Story = { args: { product: lowStock, currency: 'EUR' } };
export const Grid: Story = {
  parameters: { layout: 'padded' },
  render: (args) =>
    h(
      'div',
      { className: 'product-grid' },
      products.map((p) => ProductCard({ ...args, product: p })),
    ),
};
export const AddsToCart: Story = { play: productAdds };
