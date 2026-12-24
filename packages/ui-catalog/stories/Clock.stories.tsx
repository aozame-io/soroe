/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Clock, Countdown, Stack, type ClockProps } from '@soroe/ui/preact';

import { useMemo } from '#jsx';

/**
 * The time of day, as digits or as a face with hands. `Countdown` is the days and the time until a
 * moment.
 *
 * - `timeZone` takes an IANA name (`Asia/Tokyo`). Left out, the clock shows the time of the device
 * - It reads the clock of the browser at each tick and counts nothing itself, so it is right after the
 *   tab was in the back. Every clock on the page ticks at the same moment
 * - Until the browser has drawn once, the digits are `--:--` and the face has no hands: a server
 *   does not know the time of the reader. With `now` it shows that moment and stands still
 * - Screen readers get the time when they come to it. A change is not read out
 * - The hands jump and do not sweep, so there is nothing to turn off for people who asked for less motion
 */
const meta: Meta<ClockProps> = {
  title: 'Components/Clock',
  component: Clock,
  subcomponents: { Countdown },
  args: {
    variant: 'digital',
    timeZone: 'Asia/Tokyo',
    seconds: false,
    date: false,
    now: '2026-12-24T01:23:45Z',
    locale: 'en-US',
  },
  argTypes: {
    variant: { options: ['digital', 'analog'], control: 'inline-radio' },
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
    hour12: { control: 'boolean' },
  },
};
export default meta;

export const Default: StoryObj<ClockProps> = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('10:23 AM');
    await expect(canvasElement.querySelector('time')).toHaveAttribute(
      'datetime',
      '2026-12-24T01:23:45.000Z',
    );
  },
};

/** A face with hands. The time is there for screen readers as text. */
export const Analog: StoryObj<ClockProps> = {
  args: { variant: 'analog', seconds: true, date: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('10:23:45 AM');
    await expect(canvasElement.querySelectorAll('svg line')).toHaveLength(15);
  },
};

const ZONES = ['America/Los_Angeles', 'Europe/Paris', 'Asia/Tokyo'];

/** The same moment in three places. With `date`, each shows its own day. */
export const TimeZones: StoryObj<ClockProps> = {
  args: { variant: 'analog', date: true, hour12: false },
  render: (args) => (
    <Stack row gap="xl">
      {ZONES.map((zone) => (
        <Stack key={zone} gap="s">
          <Clock {...args} timeZone={zone} />
          <Clock {...args} timeZone={zone} variant="digital" size="s" date={false} />
        </Stack>
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('Wed, Dec 23');
    await expect(canvasElement).toHaveTextContent('Thu, Dec 24');
  },
};

/** Without `now`: the time of the device, kept up to date. */
export const Live: StoryObj<ClockProps> = {
  args: { seconds: true },
  render: ({ now: _now, timeZone: _timeZone, ...args }) => (
    <Stack row gap="xl">
      <Clock {...args} variant="analog" />
      <Clock {...args} />
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('time')).toHaveAttribute('datetime'));
    await expect(canvasElement).not.toHaveTextContent('--:--');
  },
};

/** `Countdown`: what is left until a moment, with the names of the units in the language of the app. */
export const UntilAMoment: StoryObj<ClockProps> = {
  render: ({ locale }) => (
    <Countdown
      to="2027-01-01T00:00:00+09:00"
      now="2026-12-24T01:23:45Z"
      label="Until the new year"
      {...(locale === undefined ? {} : { locale })}
    />
  ),
  play: async ({ canvas }) => {
    const left = canvas.getByRole('timer', { name: 'Until the new year' });
    await expect(left).toHaveTextContent('7days');
    await expect(left).toHaveTextContent('7 days, 13 hours, 36 minutes, 15 seconds');
  },
};

const SOON = 2000;

function Soon({ onDone }: { onDone: () => void }) {
  const to = useMemo(() => Date.now() + SOON, []);
  return <Countdown to={to} label="Until the sale" onDone={onDone} locale="en-US" />;
}

const done = fn();

/** It counts on by itself, and calls `onDone` once when the moment comes. */
export const CountingDown: StoryObj<ClockProps> = {
  render: () => <Soon onDone={done} />,
  play: async ({ canvas }) => {
    done.mockClear();
    const left = canvas.getByRole('timer', { name: 'Until the sale' });
    await waitFor(() => expect(left).toHaveTextContent('0 days, 0 hours, 0 minutes, 0 seconds'), {
      timeout: 4000,
    });
    await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
  },
};
