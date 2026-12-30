import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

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
    await waitFor(() => expect(canvasElement).toHaveTextContent('いいね 12'));
  },
};
