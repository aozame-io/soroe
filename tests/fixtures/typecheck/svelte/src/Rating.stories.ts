import type { Meta, StoryObj } from '@soroe/soroe';
import { defineMeta } from '@soroe/soroe/svelte';
import { fn } from '@soroe/soroe/test';

import Rating from './Rating.svelte';

type Args = { label: string; max: number; onrate: (value: number) => void };

const meta: Meta<Args> = {
  component: Rating,
  args: { label: 'Rating', max: 5, onrate: fn() },
};
export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {};
export const Ten: Story = { args: { max: 10 } };

// What a `*.stories.svelte` file calls in `<script module>`
export const { Story: StoryComponent } = defineMeta({ component: Rating });

// @ts-expect-error -- `max` is a number
export const Wrong: Story = { args: { max: 'ten' } };
