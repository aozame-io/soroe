import { assert, waitFor, type Meta, type StoryObj } from '@soroe/soroe';

import PostFooter from './PostFooter.astro';

/**
 * `.astro` の中の React アイランド。@astrojs/react が入っていればサーバーで HTML まで描く
 * （カタログでは hydrate しないので押しても動かない。動きは LikeButton のストーリーで見る）。
 */
const meta = {
  title: 'Content/PostFooter',
  component: PostFooter,
  args: { likes: 12 },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      assert(canvasElement.textContent.includes('いいね 12'), 'アイランドの HTML が出ていない'),
    );
  },
};
