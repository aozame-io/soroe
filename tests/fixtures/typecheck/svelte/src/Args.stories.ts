// What a story has to give, and what it may (what is an error here is one with Storybook 11's types)
import type { Meta, StoryObj } from '@soroe/soroe';
import { definePreview } from '@soroe/soroe/svelte';
import type { Component } from 'svelte';

import Rating from './Rating.svelte';

// What svelte-check makes of a `.svelte` file (`tsc` reads env.d.ts instead)
declare const Field: Component<{ label: string; max?: number }>;

const meta = { component: Field } satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Given: Story = { args: { label: 'Name', max: 3 } };
// @ts-expect-error -- no `label`
export const Forgotten: Story = {};
// @ts-expect-error -- `max` is a number
export const Wrong: Story = { args: { label: 'Name', max: 'ten' } };

const labelled = { component: Field, args: { label: 'Name' } } satisfies Meta<typeof Field>;
export const Labelled: StoryObj<typeof labelled> = {};

const plain = { component: Rating, args: { label: 'x' } } satisfies Meta<typeof Rating>;
export const Plain: StoryObj<typeof plain> = { args: { max: 3 } };

const factory = definePreview({}).meta({ component: Field });
export const Factory = factory.story({ args: { label: 'Name' } });
// @ts-expect-error -- no `label`
export const ForgottenFactory = factory.story();
export const LabelledFactory = definePreview({})
  .meta({ component: Field, args: { label: 'Name' } })
  .story();
