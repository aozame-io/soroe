import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, waitFor, within } from '@soroe/soroe/test';

import { LikeButton } from './LikeButton';

const onLike = fn<(count: number) => void>();

/** Astro の中のアイランドは、そのフレームワークの部品としてストーリーを書く。 */
const meta = {
  title: 'Islands/LikeButton',
  component: LikeButton,
  args: { initial: 3, onLike },
} satisfies Meta<typeof LikeButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await waitFor(() => expect(canvasElement).toHaveTextContent('いいね 4'));
    await expect(onLike).toHaveBeenCalledWith(4);
  },
};
