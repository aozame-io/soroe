/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Timer, type TimerProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Counts down from `duration` seconds, with a ring that shows what is left.
 *
 * - It can be paused, set back, and given more time (`extendBy` seconds, a minute if left out)
 * - The end is a moment on the clock and not a number of ticks, so it comes on time in a tab in the back
 * - `onDone` is called once when the time is up. A sound or a notification is the app's to give
 * - It has `role="timer"`. Screen readers hear how much is left at 10, 5 and 1 minute and at 30 and 10
 *   seconds, and when the time is up, not each second
 * - The ring moves in steps of a second, and does not glide for people who asked for less motion
 * - `useTimer` gives the same as values, for a layout of your own
 */
const meta: Meta<TimerProps> = {
  title: 'Components/Timer',
  component: Timer,
  args: { duration: 300, extendBy: 60 },
  argTypes: { size: { options: ['s', 'm', 'l'], control: 'inline-radio' } },
};
export default meta;

export const Default: StoryObj<TimerProps> = {
  args: { onDone: fn() },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const left = canvas.getByRole('timer');
    await expect(left).toHaveTextContent('5:00');
    await expect(canvas.getByRole('button', { name: 'Reset' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Add 1 minute' }));
    await expect(left).toHaveTextContent('6:00');
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
    await expect(canvas.getByRole('button', { name: 'Pause' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
    // Back to the start, so that a picture of the story is always the same
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(left).toHaveTextContent('5:00');
  }),
};

/** When the time is up: the ring is empty, `onDone` was called, and screen readers were told. */
export const TimeUp: StoryObj<TimerProps> = {
  args: { duration: 1, extendBy: 0, onDone: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Time is up'), {
      timeout: 4000,
    });
    await expect(args.onDone).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('timer')).toHaveTextContent('0:00');
  }),
};

/** An hour or more shows the hours too. */
export const Long: StoryObj<TimerProps> = {
  args: { duration: 5400, extendBy: 600 },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('timer')).toHaveTextContent('1:30:00');
    await expect(canvas.getByRole('button', { name: 'Add 10 minutes' })).toBeVisible();
  }),
};
