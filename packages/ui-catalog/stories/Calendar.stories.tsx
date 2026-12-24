/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Calendar,
  Grid,
  RangeCalendar,
  Muted,
  Stack,
  type CalendarProps,
  type DateRange,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Choose a day in a month. `RangeCalendar` is for a period.
 *
 * - A day is a string such as `2026-12-22`. It has no time and no time zone, so a birthday never
 *   moves
 * - Arrow keys move by day, Home and End to the ends of the week, Page Up and Page Down by month,
 *   and with Shift by year
 * - Words, digits, first day of the week, weekend, direction and calendar follow `locale`. All of
 *   them come from the browser
 * - For another calendar, write for example `ja-JP-u-ca-japanese` (Japanese eras). The days you
 *   pass and get are always Gregorian: `2026-12-22`
 * - Pass holidays and the like with `noteOf`: the day gets a dot, and its name shows below. No list
 *   of holidays is included
 * - `fill` makes it as wide as the place it is in, as on a phone
 * - If the time of the shop decides what today is, use `today={todayIn('Asia/Tokyo')}`
 * - Arrow keys also reach the days that cannot be chosen (`min`, `max`, `isOff`), so that everyone
 *   can find out which they are
 */
const meta: Meta<CalendarProps> = {
  title: 'Components/Calendar',
  component: Calendar,
  subcomponents: { RangeCalendar },
  args: {
    today: '2026-12-22',
    value: '2026-12-10',
  },
};
export default meta;

/** The locale, and the names of the two buttons, which the app translates. */
const COUNTRIES = [
  ['ja-JP', '前の月', '次の月'],
  ['en-US', 'Previous month', 'Next month'],
  ['en-GB', 'Previous month', 'Next month'],
  ['de-DE', 'Voriger Monat', 'Nächster Monat'],
  ['zh-CN', '上个月', '下个月'],
  ['ar-EG', 'الشهر السابق', 'الشهر التالي'],
  ['ja-JP-u-ca-japanese', '前の月', '次の月'],
  ['th-TH', 'เดือนก่อน', 'เดือนถัดไป'],
  ['ar-SA-u-ca-islamic-umalqura', 'الشهر السابق', 'الشهر التالي'],
  ['fa-IR', 'ماه قبل', 'ماه بعد'],
] as const;

function One({ value: first, ...props }: CalendarProps) {
  const [value, setValue] = useState(first);
  return <Calendar {...props} value={value} onChange={setValue} />;
}
function Range({ value: _one, onChange: _change, ...props }: CalendarProps) {
  const [value, setValue] = useState<DateRange>({ start: '2026-12-10', end: '2026-12-16' });
  return <RangeCalendar {...props} value={value} onChange={setValue} />;
}

export const Default: StoryObj<CalendarProps> = {
  render: (args) => <One {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const day = (name: string) => canvas.getByRole('gridcell', { name });
    await userEvent.click(day('Tuesday, December 15, 2026'));
    await waitFor(() =>
      expect(day('Tuesday, December 15, 2026')).toHaveAttribute('aria-selected', 'true'),
    );
    await userEvent.keyboard('{PageDown}');
    await waitFor(() => expect(day('Friday, January 15, 2027')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }));
    await waitFor(() => expect(canvas.getByRole('grid', { name: 'December 2026' })).toBeVisible());
  }),
};
/** Order, digits and weekends differ by country. The last four are not Gregorian. */
export const Countries: StoryObj<CalendarProps> = {
  render: (args) => (
    <Grid column="l">
      {COUNTRIES.map(([locale, previousLabel, nextLabel]) => (
        <section key={locale}>
          <Muted>{locale}</Muted>
          <One {...args} {...{ locale, previousLabel, nextLabel }} />
        </section>
      ))}
    </Grid>
  ),
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('grid', { name: '令和8年12月' })).toBeVisible();
    await expect(canvas.getByRole('grid', { name: 'ธันวาคม 2569' })).toBeVisible();
  }),
};
/**
 * Where the era changes: until January 7 it is Shōwa 64, from the 8th it is Heisei 1. The title has
 * the era of the focused day.
 */
export const EraChange: StoryObj<CalendarProps> = {
  args: {
    locale: 'ja-JP-u-ca-japanese',
    value: '1989-01-07',
    previousLabel: '前の月',
    nextLabel: '次の月',
  },
  render: (args) => <One {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('gridcell', { name: '昭和64年1月7日土曜日' }));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('grid', { name: '平成元年1月' })).toBeVisible());
  }),
};
const HOLIDAYS: Partial<Record<string, string>> = {
  '2026-05-03': '憲法記念日',
  '2026-05-04': 'みどりの日',
  '2026-05-05': 'こどもの日',
  '2026-05-06': '振替休日',
};
/**
 * Holidays. The name shows below when a day has the focus or the pointer. Screen readers say it
 * after the day.
 */
export const Holidays: StoryObj<CalendarProps> = {
  args: {
    locale: 'ja-JP',
    today: '2026-05-01',
    value: '2026-05-05',
    previousLabel: '前の月',
    nextLabel: '次の月',
    noteOf: (day) => HOLIDAYS[day],
  },
  render: (args) => <One {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('5月5日 こどもの日')).toBeVisible();
    await userEvent.hover(canvas.getByRole('gridcell', { name: '2026年5月3日日曜日, 憲法記念日' }));
    await waitFor(() => expect(canvas.getByText('5月3日 憲法記念日')).toBeVisible());
  }),
};
/** Until the end of the year, without weekends. */
export const SomeDaysOff: StoryObj<CalendarProps> = {
  args: {
    min: '2026-12-07',
    max: '2026-12-31',
    isOff: (day) => [0, 6].includes(new Date(day).getUTCDay()),
  },
  render: (args) => <One {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const saturday = canvas.getByRole('gridcell', { name: 'Saturday, December 12, 2026' });
    await userEvent.click(saturday);
    await expect(saturday).toHaveAttribute('aria-selected', 'false');
    await expect(canvas.getByRole('button', { name: 'Next month' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }),
};
/** `fill` takes the width of the place, as on a phone. */
export const Wide: StoryObj<CalendarProps> = {
  args: { fill: true },
  render: (args) => (
    <Stack>
      <One {...args} />
      <Range {...args} />
    </Stack>
  ),
};
export const FromTo: StoryObj<CalendarProps> = {
  render: (args) => <Range {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole('gridcell', { selected: true })).toHaveLength(7);
    await userEvent.click(canvas.getByRole('gridcell', { name: 'Friday, December 18, 2026' }));
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('Choose the last day'),
    );
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() =>
      expect(canvas.getAllByRole('gridcell', { selected: true })).toHaveLength(8),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('Choose the first day'),
    );
  }),
};
