import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';
import { formAction } from '@soroe/soroe/sveltekit/forms.mock';
import { expect, userEvent, within } from '@soroe/soroe/test';

import Subscribe from './Subscribe.svelte';

/**
 * `use:enhance` はサーバーに送らず `formAction` を呼ぶ（Actions に出る）。結果は beforeEach で
 * `formAction.mockResolvedValue(...)`（Storybook 11 の `@storybook/sveltekit/forms.mock` と同じ）。
 */
const meta = {
  title: 'components/Subscribe',
  component: Subscribe,
  beforeEach: () => {
    page.url = new URL('/newsletter', globalThis.location.origin);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('メール'), 'a@example.com');
    await userEvent.click(canvas.getByRole('button', { name: '登録' }));
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  play: async (context) => {
    await meta.play(context);
    const canvas = within(context.canvasElement);
    await expect(await canvas.findByRole('status')).toHaveTextContent('登録しました');
    await expect(formAction).toHaveBeenCalledOnce();
  },
};

export const Failure: Story = {
  beforeEach: () => {
    formAction.mockResolvedValue({ type: 'failure', status: 400 });
  },
  play: async (context) => {
    await meta.play(context);
    const canvas = within(context.canvasElement);
    await expect(await canvas.findByRole('status')).toHaveTextContent('登録できませんでした');
  },
};
