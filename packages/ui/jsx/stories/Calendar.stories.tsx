/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { useState } from '#jsx';

import { Calendar, Grid, RangeCalendar, Muted, type CalendarProps, type DateRange } from '../index';

/**
 * 1 か月から日を選びます。`RangeCalendar` は、ここからここまで。
 *
 * - 日は `2026-12-22` の形の文字。時刻も時差も持たないので、誕生日がずれない
 * - 矢印で日、Home と End で週の端、Page Up と Page Down で月、Shift を足すと年を動く
 * - 言葉・数字・週の始まり・週末・右から左の並び・暦は `locale` に合う。言葉のファイルは要らない。ブラウザーが持っている
 * - ほかの暦で見せるときは `ja-JP-u-ca-japanese`（和暦）のように書く。渡す日と受け取る日は、いつも西暦の `2026-12-22`
 * - 祝日などは `noteOf` で渡す。点が付き、下に名前が出る。祝日の一覧は持っていない
 * - お店の時刻で今日を決めるなら `today={todayIn('Asia/Tokyo')}`
 * - 選べない日（`min`・`max`・`isOff`）にも、矢印では乗れる。何日が選べないかを耳でも分かるように
 */
const meta: Meta<CalendarProps> = {
  title: '部品/Calendar',
  component: Calendar,
  args: {
    locale: 'en',
    today: '2026-12-22',
    value: '2026-12-10',
    previousLabel: 'Previous month',
    nextLabel: 'Next month',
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
  return (
    <RangeCalendar
      {...props}
      value={value}
      onChange={setValue}
      hints={['Choose the first day', 'Choose the last day']}
    />
  );
}

export const Default: StoryObj<CalendarProps> = {
  render: (args) => <One {...args} />,
  play: async ({ canvas, userEvent }) => {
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
  },
};
/** 並びも数字も週末も国ごとに違う。下の 4 つは、西暦でない暦。 */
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
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('grid', { name: '令和8年12月' })).toBeVisible();
    await expect(canvas.getByRole('grid', { name: 'ธันวาคม 2569' })).toBeVisible();
  },
};
/** 元号の変わり目。1 月 7 日までは昭和 64 年、8 日からは平成元年。題は、フォーカスのある日の元号になる。 */
export const EraChange: StoryObj<CalendarProps> = {
  args: {
    locale: 'ja-JP-u-ca-japanese',
    value: '1989-01-07',
    previousLabel: '前の月',
    nextLabel: '次の月',
  },
  render: (args) => <One {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('gridcell', { name: '昭和64年1月7日土曜日' }));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('grid', { name: '平成元年1月' })).toBeVisible());
  },
};
const HOLIDAYS: Partial<Record<string, string>> = {
  '2026-05-03': '憲法記念日',
  '2026-05-04': 'みどりの日',
  '2026-05-05': 'こどもの日',
  '2026-05-06': '振替休日',
};
/** 祝日。日にフォーカスかポインターが来ると、下に名前が出る。耳では、日の名前のあとに読まれる。 */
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
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('5月5日 こどもの日')).toBeVisible();
    await userEvent.hover(canvas.getByRole('gridcell', { name: '2026年5月3日日曜日, 憲法記念日' }));
    await waitFor(() => expect(canvas.getByText('5月3日 憲法記念日')).toBeVisible());
  },
};
/** 年末まで、週末をのぞく。 */
export const SomeDaysOff: StoryObj<CalendarProps> = {
  args: {
    min: '2026-12-07',
    max: '2026-12-31',
    isOff: (day) => [0, 6].includes(new Date(day).getUTCDay()),
  },
  render: (args) => <One {...args} />,
  play: async ({ canvas, userEvent }) => {
    const saturday = canvas.getByRole('gridcell', { name: 'Saturday, December 12, 2026' });
    await userEvent.click(saturday);
    await expect(saturday).toHaveAttribute('aria-selected', 'false');
    await expect(canvas.getByRole('button', { name: 'Next month' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};
export const FromTo: StoryObj<CalendarProps> = {
  render: (args) => <Range {...args} />,
  play: async ({ canvas, userEvent }) => {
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
  },
};
