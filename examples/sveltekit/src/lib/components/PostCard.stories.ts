import { goto } from '$app/navigation';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, userEvent, within } from '@soroe/soroe/test';

import Frame from './Frame.svelte';
import PostCard from './PostCard.svelte';

/** `goto` は記録だけしてページを移らない（Actions に出る）。`$env/static/public` は .env の PUBLIC_* から。 */
const meta = {
  tags: ['autodocs'],
  title: 'components/PostCard',
  component: PostCard,
  args: {
    slug: 'hello-bun',
    title: 'Bun でカタログを作る',
    excerpt: '速くて軽いカタログの作り方。',
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/support@example\.com/u)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: '続きを読む' }));
    await expect(goto).toHaveBeenCalledWith('/blog/hello-bun');
  },
};

/** デコレーターが返す枠（`{ Component }`）の中に、ストーリーが children として描かれる。 */
export const Framed: Story = {
  decorators: [() => ({ Component: Frame })],
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector('[data-frame]');
    await expect(frame).not.toBeNull();
    await expect(frame?.querySelector('button')).not.toBeNull();
  },
};
