import { assert, find, type Meta, type StoryObj } from '@soroe/soroe';
import { getRouter } from '@soroe/soroe/nuxt/app';
import { h } from 'vue';

import { NuxtLink } from '#components';

import ProductCard from './ProductCard.vue';

/** `<NuxtLink>` を押すと navigateTo の呼び出しとして記録される（ページは移らない）。 */
const meta = {
  tags: ['autodocs'],
  title: 'Shop/ProductCard',
  component: ProductCard,
  args: { id: 7, name: 'ステッカー', price: 300 },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** `parameters.nuxt.route` で今のページを決めると、NuxtLink に active のクラスが付く。 */
export const Active: Story = { parameters: { nuxt: { route: { path: '/products/7' } } } };

export const ClickName: Story = {
  play: ({ canvasElement }) => {
    find(canvasElement, 'a', HTMLAnchorElement).click();
    assert(getRouter().push.mock.calls[0]?.[0] === '/products/7', 'router.push が呼ばれていない');
  },
};

/** `#components` からも読める（Nuxt と同じ）。 */
export const WithBackLink: Story = {
  render: (args) =>
    h('div', [h(ProductCard, args), h(NuxtLink, { to: '/products' }, () => '一覧へ戻る')]),
};

/** デコレーターのテンプレートに書いた `<story />` の所に、ストーリーが描かれる。 */
export const Framed: Story = {
  decorators: [() => ({ template: '<div data-frame style="padding: 12px"><story /></div>' })],
  play: ({ canvasElement }) => {
    assert(canvasElement.querySelector('[data-frame] a') !== null, '枠の中にカードが無い');
  },
};
