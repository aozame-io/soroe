import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog';

import './counter-button';

type Args = { label: string; count: number; step: number; onChange: (e: Event) => void };

/** `component` as a tag name: the vanilla renderer creates the element and maps args to attributes/listeners. */
const meta: Meta<Args> = {
  title: 'Web Components/CounterButton',
  component: 'counter-button',
  args: { label: 'Clicks', count: 0, step: 1, onChange: fn() },
  argTypes: { step: { control: { type: 'range', min: 1, max: 10 } } },
  parameters: { layout: 'centered' },
};
export default meta;

export const Default: StoryObj<Args> = {};
export const StartsAtTen: StoryObj<Args> = { args: { count: 10, step: 5 } };
