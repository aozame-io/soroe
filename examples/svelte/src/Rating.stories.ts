import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, within } from '@soroe/soroe/test';

import Rating from './Rating.svelte';

type Args = {
  label: string;
  max: number;
  initial: number;
  readonly: boolean;
  color: string;
  onrate: (value: number) => void;
};

/**
 * A Svelte 5 component (runes, `<script lang="ts">`, a `.svelte.ts` module), compiled by the
 * Svelte plugin. New args reach the mounted component, so a picked rating stays when you
 * change the color.
 */
const meta: Meta<Args> = {
  tags: ['autodocs'],
  title: 'svelte/Rating',
  component: Rating,
  args: { label: 'Rating', max: 5, initial: 3, readonly: false, color: '#ff3e00', onrate: fn() },
  argTypes: {
    color: { control: 'color' },
    max: { control: { type: 'range', min: 3, max: 10 } },
  },
  parameters: { layout: 'centered' },
};
export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {};
export const ReadOnly: Story = { args: { readonly: true, initial: 4 } };
export const TenStars: Story = { args: { max: 10, initial: 7, color: '#5b5bd6' } };

/** `render` returns `{ Component, props }`, the Storybook Svelte shape. */
export const Empty: Story = {
  render: (args) => ({ Component: Rating, props: { ...args, initial: 0, label: 'Not rated yet' } }),
};

export const ClickRates: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('click the 5th star', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: '5 of 5' }));
    });
    await step('shows 5 / 5', async () => {
      await expect(await canvas.findByText('5 / 5')).toBeVisible();
    });
  },
};
