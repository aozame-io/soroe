import { assert, find, type Meta, type StoryObj } from '@soroe/soroe';

import { SiteHeader } from './SiteHeader';

/** `next/link`・`next/image`（画像の静的インポート）・`next/font/google`・`usePathname` と CSS Modules を使うヘッダー。 */
const meta = {
  title: 'Layout/SiteHeader',
  component: SiteHeader,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SiteHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** `import logo from '@/assets/logo.svg'` は Next.js と同じく幅・高さ付きのオブジェクトになる。 */
export const Home: Story = {
  play: ({ canvasElement }) => {
    const img = find(canvasElement, 'img', HTMLImageElement);
    assert(img.getAttribute('width') === '32', '静的インポートの幅が付いていない');
    assert(img.src.includes('logo'), '画像の URL になっていない');
  },
};

/** `parameters.nextjs.navigation.pathname` で今のページを決める。 */
export const OnProducts: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products' } } },
  play: ({ canvasElement }) => {
    const current = find(canvasElement, '[aria-current="page"]');
    assert(current.textContent === '商品', '今のページが「商品」になっていない');
  },
};
