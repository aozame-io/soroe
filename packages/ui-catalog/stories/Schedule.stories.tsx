/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor, within } from '@soroe/soroe/test';
import { Schedule, type ScheduleEvent, type ScheduleProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

type Args = ScheduleProps<ScheduleEvent>;

const EVENTS: ScheduleEvent[] = [
  { id: 'trip', title: 'Trip to Kyoto', start: '2026-12-17', end: '2026-12-18', tone: 'success' },
  { id: 'standup', title: 'Standup', start: '2026-12-21T09:30', end: '2026-12-21T10:00' },
  { id: 'review', title: 'Design review', start: '2026-12-22T10:00', end: '2026-12-22T11:30' },
  {
    id: 'call',
    title: 'Call Ada',
    start: '2026-12-22T10:30',
    end: '2026-12-22T11:00',
    tone: 'warning',
  },
  {
    id: 'lunch',
    title: 'Lunch',
    start: '2026-12-22T12:00',
    end: '2026-12-22T13:00',
    tone: 'neutral',
  },
  { id: 'invoice', title: 'Send the invoice', start: '2026-12-22T15:00', end: '2026-12-22T15:30' },
  {
    id: 'release',
    title: 'Release',
    start: '2026-12-23T14:00',
    end: '2026-12-23T16:00',
    tone: 'danger',
  },
  { id: 'holiday', title: 'Holiday', start: '2026-12-24', end: '2026-12-25', tone: 'success' },
  { id: 'dentist', title: 'Dentist', start: '2026-12-28T16:00', end: '2026-12-28T17:00' },
];

/**
 * Events on their days and hours: a month, a week, or one day.
 *
 * - The day that is shown and the view are in the state of the app. Without `onViewChange` there is
 *   one view, and no switch
 * - Times are written as a clock on the wall shows them, `2026-12-22T09:30`, and whole days as
 *   `2026-12-22`. The app turns them into the time zone it shows
 * - Events of the same time stand side by side
 * - `onOpen` is a press on an event. `onCreate` is a press on the button of a day, or on a free hour
 * - With `onMove`, an event is dragged to another day or hour, or moved with Shift and an arrow key.
 *   A finger first rests on it for a moment. The app puts the new times into the event
 * - With `onResize`, the lower edge of an event is dragged to change its end, or Alt, Shift and an
 *   arrow key change it
 */
const meta: Meta<Args> = {
  title: 'Components/Schedule',
  component: Schedule,
  args: {
    label: 'My schedule',
    events: EVENTS,
    day: '2026-12-22',
    view: 'week',
    today: '2026-12-22',
    now: '2026-12-22T11:10',
    locale: 'en-US',
    onOpen: fn(),
    onCreate: fn(),
  },
};
export default meta;

function Shown({ day: firstDay, view: firstView, events: first, ...props }: Args) {
  const [day, setDay] = useState(firstDay);
  const [view, setView] = useState(firstView);
  const [events, setEvents] = useState(first);
  const take = (changed: ScheduleEvent, times: { start: string; end: string }): void =>
    setEvents(
      events.with(
        events.findIndex(({ id }) => id === changed.id),
        { ...changed, ...times },
      ),
    );
  return (
    <Schedule
      {...props}
      events={events}
      day={day}
      view={view}
      onDayChange={setDay}
      onViewChange={setView}
      onMove={take}
      onResize={take}
    />
  );
}

function OneView({ day: first, ...props }: Args) {
  const [day, setDay] = useState(first);
  return <Schedule {...props} day={day} onDayChange={setDay} />;
}

export const Week: StoryObj<Args> = {
  render: (args) => <Shown {...args} />,
  play: inEnglish(async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText('Dec 20 – 26, 2026')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /Design review/u }));
    await expect(args.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'review' }));
    await userEvent.click(
      canvas.getByRole('button', { name: 'Add on Wednesday, December 23, 2026' }),
    );
    await expect(args.onCreate).toHaveBeenCalledWith({ start: '2026-12-23', end: '2026-12-23' });
    await userEvent.click(canvas.getByRole('button', { name: 'Next week' }));
    await waitFor(() => expect(canvas.getByText('Dec 27, 2026 – Jan 2, 2027')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Today' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'Month' }));
    await waitFor(() => expect(canvas.getByText('December 2026')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: '2 more' }));
    await waitFor(() => expect(canvas.getByText('Tuesday, December 22, 2026')).toBeVisible());
    await userEvent.click(canvas.getByRole('radio', { name: 'Week' }));
    // Shift and an arrow move an event, and it keeps the focus
    const standup = await canvas.findByRole('button', { name: /Standup/u });
    standup.focus();
    const focused = (name: RegExp) =>
      waitFor(() => expect(canvas.getByRole('button', { name })).toHaveFocus());
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    await focused(/Standup\s*9:45/u);
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await waitFor(() =>
      expect(
        within(canvas.getByRole('region', { name: 'Tuesday, December 22, 2026' })).getByRole(
          'button',
          { name: /Standup/u },
        ),
      ).toHaveFocus(),
    );
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    await focused(/Standup\s*9:30/u);
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    await waitFor(() =>
      expect(
        within(canvas.getByRole('region', { name: 'Monday, December 21, 2026' })).getByRole(
          'button',
          { name: /Standup/u },
        ),
      ).toHaveFocus(),
    );
    // Alt, Shift and an arrow change its end
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
    await focused(/Standup\s*9:30.*10:15/u);
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowUp}{/Shift}{/Alt}');
    await focused(/Standup\s*9:30.*10:00/u);
  }),
};

/** The first events of each day. The number of a day, and the count of the rest, lead to that day. */
export const Month: StoryObj<Args> = {
  args: { view: 'month' },
  render: (args) => <Shown {...args} />,
};

/** One day, wide enough for what happens at the same time. */
export const Day: StoryObj<Args> = {
  args: { view: 'day' },
  render: (args) => <Shown {...args} />,
};

/**
 * `locale` says the words, the day a week begins with, the days off, and 12 or 24 hours. Here a week
 * in Japan, with one view only.
 */
export const Japanese: StoryObj<Args> = {
  args: { locale: 'ja-JP' },
  render: (args) => <OneView {...args} />,
};
