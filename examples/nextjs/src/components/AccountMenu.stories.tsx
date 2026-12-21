import type { Meta, StoryObj } from 'soroe';
import { cookies } from 'soroe/nextjs/headers.mock';
import { expect } from 'soroe/test';

import { AccountMenu } from './AccountMenu';

/** 中に入れ子になった async のサーバーコンポーネントも、読み込みを待ってから描かれる。 */
const meta = {
  title: 'Account/AccountMenu',
  component: AccountMenu,
} satisfies Meta<typeof AccountMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {
  beforeEach() {
    cookies().set('name', 'あおい');
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('ようこそ、あおいさん')).toBeInTheDocument();
  },
};
