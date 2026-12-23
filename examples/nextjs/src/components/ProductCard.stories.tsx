import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { ProductCard } from './ProductCard';

/** `next/image` の `fill` と、`@/lib` のエイリアスを使うカード。 */
const meta = {
  tags: ['autodocs'],
  title: 'Products/ProductCard',
  component: ProductCard,
  // カタログをサブパスに置いても画像が出るよう、public/ のファイルを相対パスで渡す
  args: { id: 'mug', name: 'ロゴ入りマグカップ', price: 1800, image: './logo.svg' },
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SoldOut: Story = { args: { soldOut: true } };

/** argTypes を書かなくても、コンポーネントの props の型から Controls が出る。 */
export const PropsFromTypes: Story = {
  play: async ({ argTypes }) => {
    await expect(Object.keys(argTypes)).toEqual(
      expect.arrayContaining(['id', 'name', 'price', 'image', 'soldOut']),
    );
    await expect(argTypes.soldOut?.table?.defaultValue?.summary).toBe('false');
  },
};
