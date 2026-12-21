import { assert, waitFor, type Meta, type StoryObj } from 'web-catalog';

import { Greeting } from './Greeting';

/** async のサーバーコンポーネントもそのまま `component` に書ける。`cookies()` の値は parameters から。 */
const meta = {
  title: 'Account/Greeting',
  component: Greeting,
} satisfies Meta<typeof Greeting>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {};

export const SignedIn: Story = {
  parameters: { nextjs: { cookies: { name: 'あおい' } } },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      assert(canvasElement.textContent.includes('あおいさん'), 'cookie の名前が出ていない'),
    );
  },
};
