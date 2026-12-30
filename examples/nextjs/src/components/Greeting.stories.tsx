import type { Meta, StoryObj } from '@soroe/soroe';
import { cookies } from '@soroe/soroe/nextjs/headers.mock';
import { expect, waitFor } from '@soroe/soroe/test';

import { Greeting } from './Greeting';

/** async のサーバーコンポーネントもそのまま `component` に書ける。`cookies()` は Storybook と同じく beforeEach で書き込む。 */
const meta = {
  title: 'Account/Greeting',
  component: Greeting,
} satisfies Meta<typeof Greeting>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {};

export const SignedIn: Story = {
  beforeEach() {
    cookies().set('name', 'あおい');
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('あおいさん'));
    await expect(cookies().get).toHaveBeenCalledWith('name');
  },
};
