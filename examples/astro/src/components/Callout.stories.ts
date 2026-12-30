import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Callout from './Callout.astro';

/**
 * `.astro` のコンポーネント。HTML はサーバー（Astro の Container API）で描かれる。
 * `slots` の arg は名前つきスロットに入る HTML。
 */
const meta = {
  tags: ['autodocs'],
  title: 'Content/Callout',
  component: Callout,
  args: {
    title: 'お知らせ',
    tone: 'info',
    slots: { default: '<p>メンテナンスは <strong>12 月 24 日</strong> です。</p>' },
  },
  argTypes: { tone: { control: 'inline-radio', options: ['info', 'warning', 'danger'] } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('12 月 24 日'));
  },
};

export const Warning: Story = { args: { tone: 'warning', title: '注意' } };

export const WithFooter: Story = {
  args: {
    tone: 'danger',
    title: '危険',
    slots: { default: '<p>元に戻せません。</p>', footer: '最終更新: 2026-12-21' },
  },
};

/** スロットを渡さないと `<slot>` の中身（既定の文）が出る。 */
export const EmptyBody: Story = { args: { slots: {} } };
