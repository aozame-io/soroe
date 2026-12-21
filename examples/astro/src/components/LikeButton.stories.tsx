import { assert, find, fn, waitFor, type Meta, type StoryObj } from 'web-catalog';

import { LikeButton } from './LikeButton';

const onLike = fn<[count: number], undefined>();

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
    find(canvasElement, 'button', HTMLButtonElement).click();
    await waitFor(() => assert(canvasElement.textContent.includes('いいね 4'), '数が増えていない'));
    assert(onLike.mock.calls[0]?.[0] === 4, 'onLike(4) が呼ばれていない');
  },
};
