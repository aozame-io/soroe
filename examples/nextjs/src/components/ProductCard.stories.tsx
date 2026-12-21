import type { Meta, StoryObj } from '@soroe/soroe';

import { ProductCard } from './ProductCard';

/** `next/image` の `fill` と、`@/lib` のエイリアスを使うカード。 */
const meta = {
  tags: ['autodocs'],
  title: 'Products/ProductCard',
  component: ProductCard,
  args: { id: 'mug', name: 'ロゴ入りマグカップ', price: 1800, image: '/logo.svg' },
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SoldOut: Story = { args: { soldOut: true } };
