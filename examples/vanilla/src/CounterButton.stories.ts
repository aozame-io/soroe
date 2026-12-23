import { expect, fn } from '@soroe/soroe/test';

import preview from '../.soroe/preview';
import './CounterButton';

type Args = { label: string; count: number; step: number; onChange: (e: Event) => unknown };

/**
 * CSF Factories (Storybook's CSF 4): `preview.meta()` → `meta.story()`. `component` is a tag name:
 * the vanilla renderer creates the element and maps args to attributes/listeners.
 */
const meta = preview.type<{ args: Args }>().meta({
  title: 'Web Components/CounterButton',
  component: 'counter-button',
  tags: ['autodocs'],
  args: { label: 'Clicks', count: 0, step: 1, onChange: fn() },
  argTypes: { step: { control: { type: 'range', min: 1, max: 10 } } },
  parameters: { layout: 'centered' },
});

export const Default = meta.story();
export const StartsAtTen = meta.story({ args: { count: 10, step: 5 } });
/** `.extend()` keeps StartsAtTen's args and changes only the step. */
export const BigSteps = StartsAtTen.extend({ args: { step: 10 } });
/** Its docs page ends with a diagram of these clicks, by `@soroe/addon-flow`. */
export const CountedToTwo = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await userEvent.click(canvas.getByRole('button'));
    await expect(canvas.getByRole('button')).toHaveTextContent('Clicks: 2');
  },
});

// `.test()` adds tests under the story in the sidebar; each runs after the story renders.
Default.test('counts up when clicked', async ({ canvas, userEvent, args }) => {
  await userEvent.click(canvas.getByRole('button'));
  await expect(canvas.getByRole('button')).toHaveTextContent('Clicks: 1');
  await expect(args.onChange).toHaveBeenCalled();
});

BigSteps.test('adds ten per click', async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button'));
  await expect(canvas.getByRole('button')).toHaveTextContent('Clicks: 20');
});
