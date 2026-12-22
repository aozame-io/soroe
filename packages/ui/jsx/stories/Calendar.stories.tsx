/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { useState } from '#jsx';

import { Calendar, RangeCalendar, type CalendarProps, type DateRange } from '../index';

/**
 * 1 か月から日を選びます。`RangeCalendar` は、ここからここまで。
 *
 * - 日は `2026-12-22` の形の文字。時刻も時差も持たないので、誕生日がずれない
 * - 矢印で日、Home と End で週の端、Page Up と Page Down で月、Shift を足すと年を動く
 * - 週の始まりと言葉は `locale` に合う。変えるなら `weekStart`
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
export const Japanese: StoryObj<CalendarProps> = {
  args: { locale: 'ja', previousLabel: '前の月', nextLabel: '次の月' },
  render: (args) => (
    <div lang="ja">
      <One {...args} />
    </div>
  ),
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
