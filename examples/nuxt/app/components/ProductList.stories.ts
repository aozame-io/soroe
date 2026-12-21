import { assert, find, waitFor, type Meta, type StoryObj } from '@soroe/soroe';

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
    await waitFor(() =>
      assert(canvasElement.querySelectorAll('li').length === 2, '商品が 2 つ出ていない'),
    );
    find(canvasElement, 'button', HTMLButtonElement).click();
    await waitFor(() =>
      assert(
        canvasElement.textContent.includes(`1 点 / ${formatYen(1800)}`),
        'カートに入っていない',
      ),
    );
  },
};

export const Empty: Story = { parameters: { nuxt: { fetch: { '/api/products': [] } } } };

/** 応答を書かなかったときはエラーになる。 */
export const NoMock: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      assert(canvasElement.querySelector('[role="alert"]') !== null, 'エラーが出ていない'),
    );
  },
};
