/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import {
  Button,
  formatElapsed,
  Stack,
  Stopwatch,
  useStopwatch,
  type StopwatchProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Counts the time up from zero, with pauses and laps.
 *
 * - The time is the difference to the moment it was started. Nothing is counted in ticks, so a tab
 *   in the back or a sleeping device loses no time
 * - `precision` is how fine it shows: seconds, tenths or hundredths
 * - It has `role="timer"`. Screen readers get the time when they come to it, and are told each lap, not
 *   each tick
 * - The newest lap is on top. Each row has how long the lap took and the time since the start
 * - `useStopwatch` gives the same as values, for a layout of your own
 */
const meta: Meta<StopwatchProps> = {
  title: 'Components/Stopwatch',
  component: Stopwatch,
  args: { precision: 'centisecond', noLaps: false },
  argTypes: {
    precision: { options: ['second', 'tenth', 'centisecond'], control: 'inline-radio' },
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<StopwatchProps> = {
  args: { onLap: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const time = canvas.getByRole('timer');
    await expect(time).toHaveTextContent('0:00.00');
    await expect(canvas.getByRole('button', { name: 'Lap' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(time).not.toHaveTextContent('0:00.00'));
    await userEvent.click(canvas.getByRole('button', { name: 'Lap' }));
    await expect(args.onLap).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('status')).toHaveTextContent(/^Lap 1, 0:00\.\d\d$/u);
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
    await expect(canvas.getByRole('listitem')).toHaveTextContent('Lap 1');
    await expect(canvas.getByRole('button', { name: 'Resume' })).toBeVisible();
    // Back to the start, so that a picture of the story is always the same
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(time).toHaveTextContent('0:00.00');
    await expect(canvas.queryByRole('listitem')).toBeNull();
  }),
};

/** Whole seconds, and no laps: for how long a task took. */
export const SecondsOnly: StoryObj<StopwatchProps> = {
  args: { precision: 'second', noLaps: true },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('timer')).toHaveTextContent('0:00');
    await expect(canvas.queryByRole('button', { name: 'Lap' })).toBeNull();
  }),
};

function Own() {
  const watch = useStopwatch({ precision: 'tenth' });
  return (
    <Stack row gap="m">
      <Button onClick={watch.running ? watch.pause : watch.start}>
        {watch.running ? 'Pause' : 'Start'}
      </Button>
      <span role="timer">{formatElapsed(watch.elapsed, 'tenth')}</span>
    </Stack>
  );
}

/** With `useStopwatch`: the app draws it, the hook keeps the time. */
export const WithUseStopwatch: StoryObj<StopwatchProps> = {
  render: () => <Own />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(canvas.getByRole('timer')).not.toHaveTextContent('0:00.0'));
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
  }),
};
