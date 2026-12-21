import { assert, find, type, waitFor, type Meta, type StoryObj } from 'web-catalog';

import Subscribe from './Subscribe.svelte';

/** `use:enhance` の送信は止めて Actions に出す。結果は `parameters.sveltekit.formResult`。 */
const meta = {
  title: 'components/Subscribe',
  component: Subscribe,
  parameters: { sveltekit: { page: { url: '/newsletter' } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  play: async ({ canvasElement }) => {
    await type(find(canvasElement, 'input', HTMLInputElement), 'a@example.com');
    find(canvasElement, 'button', HTMLButtonElement).click();
    await waitFor(() =>
      assert(canvasElement.textContent.includes('登録しました'), '結果が出ていない'),
    );
  },
};

export const Failure: Story = {
  parameters: { sveltekit: { formResult: { type: 'failure', status: 400 } } },
  play: async ({ canvasElement }) => {
    await type(find(canvasElement, 'input', HTMLInputElement), 'a@example.com');
    find(canvasElement, 'button', HTMLButtonElement).click();
    await waitFor(() =>
      assert(canvasElement.textContent.includes('登録できませんでした'), '失敗が出ていない'),
    );
  },
};
