import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, within } from '@soroe/soroe/test';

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
  play: async ({ canvasElement }) => {
    // 静的インポートの画像から、幅と URL が付く
    const img = canvasElement.querySelector('img');
    await expect(img).toHaveAttribute('width', '32');
    await expect(img).toHaveAttribute('src', expect.stringContaining('logo'));
  },
};

/** `parameters.nextjs.navigation.pathname` で今のページを決める。 */
export const OnProducts: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products' } } },
  play: async ({ canvasElement }) => {
    const current = within(canvasElement).getByRole('link', { current: 'page' });
    await expect(current).toHaveTextContent(/^商品$/u);
  },
};
