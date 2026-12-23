import type { A11yViolation } from '@soroe/addon-a11y';
import { fn, type Meta, type StoryObj } from '@soroe/soroe';
// Reaches a declaration written by hand for a file that is not TypeScript (Story.svelte)
import { defineMeta } from '@soroe/soroe/svelte';
import { expect, within } from '@soroe/soroe/test';

type Args = { text: string; dismissible: boolean; onDismiss: () => void };

const meta: Meta<Args> = {
  title: 'HTML/Banner',
  args: { text: 'Welcome back', dismissible: false, onDismiss: fn() },
  render: ({ text, dismissible }) =>
    `<div role="status">${text}${dismissible ? ' <button>Dismiss</button>' : ''}</div>`,
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const Dismissible: Story = {
  args: { dismissible: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button')).toBeVisible();
  },
};

export const serious = (violations: A11yViolation[]): number => violations.length;
export const story = (): unknown => defineMeta({}).Story;

// @ts-expect-error -- `dismissible` is a boolean
export const Wrong: Story = { args: { dismissible: 'yes' } };
