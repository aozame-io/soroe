/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { useState } from '#jsx';

import {
  DateField,
  DatePicker,
  DateRangePicker,
  Fieldset,
  FormField,
  Stack,
  TimeField,
  type DatePickerProps,
  type DateRange,
} from '../index';

/**
 * 日付と時刻の欄です。
 *
 * - `DateField`: 打つだけ。誕生日のように、遠くて分かっている日に
 * - `DatePicker`: 曜日を見て選びたいとき。打つこともできる
 * - `DateRangePicker`: ここからここまで。何の期間かは `Fieldset` で書く
 * - `TimeField`: 時刻。値は `09:30` の形
 *
 * 打つ欄はブラウザーのものなので、年月日の順や 12 時間・24 時間は、アプリの言葉でなく使う人の設定に合います。
 * カレンダーの言葉は `locale` です。Firefox では、欄の中にブラウザーの印も出ます。
 */
const meta: Meta<DatePickerProps> = {
  title: '部品/DatePicker',
  component: DatePicker,
  args: {
    locale: 'en',
    today: '2026-12-22',
    value: '2026-12-10',
    previousLabel: 'Previous month',
    nextLabel: 'Next month',
    openLabel: 'Open the calendar',
  },
};
export default meta;

function Day({ value: first, ...props }: DatePickerProps) {
  const [value, setValue] = useState(first);
  return (
    <FormField label="Delivery">
      {(control) => <DatePicker {...props} {...control} value={value} onChange={setValue} />}
    </FormField>
  );
}
function Stay({ value: _one, onChange: _change, ...props }: DatePickerProps) {
  const [value, setValue] = useState<DateRange>({ start: '2026-12-10', end: undefined });
  return (
    <Fieldset legend="Your stay">
      <DateRangePicker
        {...props}
        value={value}
        onChange={setValue}
        endLabels={['From', 'To']}
        hints={['Choose the first day', 'Choose the last day']}
      />
    </Fieldset>
  );
}
function Typed() {
  const [day, setDay] = useState<string | undefined>('1990-04-01');
  const [time, setTime] = useState<string | undefined>('09:30');
  return (
    <Stack>
      <FormField label="Birthday">
        {(control) => <DateField {...control} value={day} onChange={setDay} />}
      </FormField>
      <FormField label="Wake me up at">
        {(control) => <TimeField {...control} value={time} onChange={setTime} />}
      </FormField>
      <output>{`${day ?? 'none'} ${time ?? 'none'}`}</output>
    </Stack>
  );
}

export const Default: StoryObj<DatePickerProps> = {
  render: (args) => <Day {...args} />,
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Open the calendar' });
    await userEvent.click(button);
    const day = (name: string) => canvas.getByRole('gridcell', { name });
    await waitFor(() => expect(day('Thursday, December 10, 2026')).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(day('Friday, December 11, 2026')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByLabelText('Delivery')).toHaveValue('2026-12-11'));
    await waitFor(() => expect(button).toHaveFocus());
  },
};
/** 開いたままの見本。 */
export const Open: StoryObj<DatePickerProps> = {
  render: (args) => <Day {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open the calendar' }));
    await waitFor(() => expect(canvas.getByRole('grid', { name: 'December 2026' })).toBeVisible());
  },
};
export const FromTo: StoryObj<DatePickerProps> = {
  render: (args) => <Stay {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open the calendar' }));
    const day = (name: string) => canvas.findByRole('gridcell', { name });
    await userEvent.click(await day('Saturday, December 19, 2026'));
    await userEvent.click(await day('Monday, December 14, 2026'));
    await waitFor(() => expect(canvas.getByLabelText('From')).toHaveValue('2026-12-14'));
    await expect(canvas.getByLabelText('To')).toHaveValue('2026-12-19');
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};
export const ToType: StoryObj<DatePickerProps> = {
  render: () => <Typed />,
  play: async ({ canvas, userEvent }) => {
    const time = canvas.getByLabelText('Wake me up at');
    await userEvent.clear(time);
    await waitFor(() => expect(canvas.getByText('1990-04-01 none')).toBeVisible());
    await userEvent.type(time, '10:15');
    await waitFor(() => expect(canvas.getByText('1990-04-01 10:15')).toBeVisible());
  },
};
