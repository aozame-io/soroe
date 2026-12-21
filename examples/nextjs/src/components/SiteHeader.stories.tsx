import { assert, find, type Meta, type StoryObj } from 'web-catalog';
import { getRouter } from 'web-catalog/nextjs/navigation';

import { SiteHeader } from './SiteHeader';

/** `next/link`・`next/image`・`next/font/google`・`usePathname` と CSS Modules を使うヘッダー。 */
const meta = {
  title: 'Layout/SiteHeader',
  component: SiteHeader,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SiteHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

/** `parameters.nextjs.navigation.pathname` で今のページを決める。 */
export const OnProducts: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products' } } },
  play: ({ canvasElement }) => {
    const current = find(canvasElement, '[aria-current="page"]');
    assert(current.textContent === '商品', '今のページが「商品」になっていない');
  },
};

/** リンクを押してもページは移らず、router.push の呼び出しとして記録される。 */
export const ClickLink: Story = {
  play: ({ canvasElement }) => {
    find(canvasElement, 'a[href="/about"]', HTMLAnchorElement).click();
    const [call] = getRouter().push.mock.calls;
    assert(call?.[0] === '/about', 'router.push("/about") が呼ばれていない');
  },
};
