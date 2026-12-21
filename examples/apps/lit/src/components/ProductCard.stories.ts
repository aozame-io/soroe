import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';

import { lowStock, onSale, products, shirt, soldOut, type Product } from '../../../shared/data';
import { productAdds } from '../../../shared/plays';
import './ProductCard';

type Args = { product: Product; currency: string; onAddToCart: (id: string) => void };

const card = (a: Args, p: Product) =>
  html`<ui-product-card
    .product=${p}
    currency=${a.currency}
    @ui-add-to-cart=${(e: CustomEvent<string>) => a.onAddToCart(e.detail)}
  ></ui-product-card>`;

const meta = {
  title: 'Commerce/ProductCard',
  component: 'ui-product-card',
  args: { product: shirt, currency: 'USD', onAddToCart: fn() },
  argTypes: { currency: { control: 'select', options: ['USD', 'EUR', 'JPY'] } },
  render: (a) => card(a, a.product),
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const OnSale: Story = { args: { product: onSale } };
export const SoldOut: Story = { args: { product: soldOut } };
export const LowStock: Story = { args: { product: lowStock, currency: 'EUR' } };
export const Grid: Story = {
  parameters: { layout: 'padded' },
  render: (a) => html`<div class="product-grid">${products.map((p) => card(a, p))}</div>`,
};
export const AddsToCart: Story = { play: productAdds };
