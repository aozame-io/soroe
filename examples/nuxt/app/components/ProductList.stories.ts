import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, userEvent, waitFor, within } from '@soroe/soroe/test';

import { formatYen } from '~/utils/price';

import ProductList from './ProductList.vue';

const products = [
  { id: 1, name: 'ロゴ入りマグカップ', price: 1800 },
  { id: 2, name: 'トートバッグ', price: 2400 },
];

/**
 * `await useFetch('/api/products')` の応答は `parameters.nuxt.fetch` に書く。
 * 書いていない URL はエラーになる（ストーリーから本物の API を呼ばない）。
 */
const meta = {
  title: 'Shop/ProductList',
  component: ProductList,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: { nuxt: { fetch: { '/api/products': products } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(2));
    const [add] = canvas.getAllByRole('button');
    if (add) await userEvent.click(add);
    await waitFor(() => expect(canvasElement).toHaveTextContent(`1 点 / ${formatYen(1800)}`));
  },
};

export const Empty: Story = { parameters: { nuxt: { fetch: { '/api/products': [] } } } };

/** 応答を書かなかったときはエラーになる。 */
export const NoMock: Story = {
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('alert')).toBeVisible();
  },
};
