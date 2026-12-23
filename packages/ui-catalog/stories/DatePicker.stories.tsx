/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  DateField,
  DatePicker,
  DateRangePicker,
  Fieldset,
  FormField,
  Grid,
  Stack,
  TimeField,
  type DatePickerProps,
  type DateRange,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Fields for dates and times.
 *
 * - `DateField`: only typing. For a day that is far away and known, such as a birthday
 * - `DatePicker`: to see the days of the week. Typing works too
 * - `DateRangePicker`: from one day to another. Say with `Fieldset` what the period is
 * - `TimeField`: a time, as `09:30`
 *
 * All of them follow `locale`: the order of year, month and day, separators, digits, 12 or 24
 * hours, and the calendar. The value is always `2026-12-22` and `21:05`.
 *
 * - Digits can be typed in full width or in the script of the country. A finished part moves on to
 *   the next. Up and down arrows change it by one
 * - With Japanese eras (`ja-JP-u-ca-japanese`) people choose the era and type the year. May of
 *   Heisei 31 becomes May of Reiwa 1
 * - With the Chinese and the Hebrew calendar, typing is Gregorian
 * - The names of the parts come from the browser, in its words for the language. Change them with
 *   `partLabels`
 * - `DateField` and `TimeField` without a `locale` are the fields of the browser: the order follows
 *   the settings of the user, and phones show their own picker
 */
const meta: Meta<DatePickerProps> = {
  title: 'Components/DatePicker',
  component: DatePicker,
  subcomponents: { DateField, DateRangePicker, TimeField },
  args: {
    today: '2026-12-22',
    value: '2026-12-10',
  },
};
export default meta;

/** What the parts of a field show, one after the other. */
const typed = (field: HTMLElement): string =>
  [...field.querySelectorAll<HTMLInputElement>('input[data-part]')].map((el) => el.value).join('');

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
      <DateRangePicker {...props} value={value} onChange={setValue} />
    </Fieldset>
  );
}
function Typed() {
  const [day, setDay] = useState<string | undefined>('1990-04-01');
  const [time, setTime] = useState<string | undefined>('09:30');
  return (
    <Stack>
      <FormField label="Birthday">
        {(control) => (
          <DateField
            {...control}
            locale="en-GB"
            autoComplete="bday"
            value={day}
            onChange={setDay}
          />
        )}
      </FormField>
      <FormField label="Wake me up at">
        {(control) => <TimeField {...control} locale="en-US" value={time} onChange={setTime} />}
      </FormField>
      <FormField label="The browser's own">
        {(control) => <DateField {...control} value={day} onChange={setDay} />}
      </FormField>
      <output>{`${day ?? 'none'} ${time ?? 'none'}`}</output>
    </Stack>
  );
}

export const Default: StoryObj<DatePickerProps> = {
  render: (args) => <Day {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Open the calendar' });
    await userEvent.click(button);
    const day = (name: string) => canvas.getByRole('gridcell', { name });
    await waitFor(() => expect(day('Thursday, December 10, 2026')).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(day('Friday, December 11, 2026')).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(typed(canvas.getByRole('group', { name: 'Delivery' }))).toBe('12112026'),
    );
    await waitFor(() => expect(button).toHaveFocus());
  }),
};
/** Shown open. */
export const Open: StoryObj<DatePickerProps> = {
  render: (args) => <Day {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open the calendar' }));
    await waitFor(() => expect(canvas.getByRole('grid', { name: 'December 2026' })).toBeVisible());
  }),
};
export const FromTo: StoryObj<DatePickerProps> = {
  render: (args) => <Stay {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open the calendar' }));
    const day = (name: string) => canvas.findByRole('gridcell', { name });
    await userEvent.click(await day('Saturday, December 19, 2026'));
    await userEvent.click(await day('Monday, December 14, 2026'));
    await waitFor(() =>
      expect(typed(canvas.getByRole('group', { name: 'From' }))).toBe('12142026'),
    );
    await expect(typed(canvas.getByRole('group', { name: 'To' }))).toBe('12192026');
    await expect(canvas.queryByRole('dialog')).toBeNull();
  }),
};
export const ToType: StoryObj<DatePickerProps> = {
  render: () => <Typed />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'day Birthday' }));
    // `4` can only be April: the year is next
    await userEvent.keyboard('2241985');
    await waitFor(() => expect(canvas.getByText('1985-04-22 09:30')).toBeVisible());
    await userEvent.click(canvas.getByRole('textbox', { name: 'hour Wake me up at' }));
    await userEvent.keyboard('1015');
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'PM');
    await waitFor(() => expect(canvas.getByText('1985-04-22 22:15')).toBeVisible());
  }),
};

const COUNTRIES = [
  ['ja-JP', '配達日', 'カレンダーを開く', '時刻'],
  ['ja-JP-u-ca-japanese', '生年月日', 'カレンダーを開く', '時刻'],
  ['en-US', 'Delivery', 'Open the calendar', 'Time'],
  ['en-GB', 'Delivery', 'Open the calendar', 'Time'],
  ['de-DE', 'Lieferung', 'Kalender öffnen', 'Uhrzeit'],
  ['zh-CN', '送货日期', '打开日历', '时间'],
  ['ko-KR', '배송일', '달력 열기', '시간'],
  ['ar-EG', 'التسليم', 'افتح التقويم', 'الوقت'],
  ['th-TH', 'วันจัดส่ง', 'เปิดปฏิทิน', 'เวลา'],
] as const;
function Everywhere(props: DatePickerProps) {
  const [day, setDay] = useState<string | undefined>('2026-12-10');
  const [time, setTime] = useState<string | undefined>('21:05');
  return (
    <Grid column="l">
      {COUNTRIES.map(([locale, label, openLabel, timeLabel]) => (
        <div key={locale} dir={locale === 'ar-EG' ? 'rtl' : 'ltr'}>
          <FormField label={label} hint={locale}>
            {(control) => (
              <Stack>
                <DatePicker
                  {...props}
                  {...control}
                  {...{ locale, openLabel }}
                  value={day}
                  onChange={setDay}
                />
                <TimeField aria-label={timeLabel} locale={locale} value={time} onChange={setTime} />
              </Stack>
            )}
          </FormField>
        </div>
      ))}
    </Grid>
  );
}
/**
 * The same day and time in several countries. Change any of them: they share one value, so all of
 * them change.
 */
export const Countries: StoryObj<DatePickerProps> = {
  render: (args) => <Everywhere {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const group = (name: string) => canvas.getByRole('group', { name });
    await expect(group('生年月日').querySelector('select')).toHaveValue('Reiwa');
    await userEvent.click(canvas.getByRole('textbox', { name: 'Tag Lieferung' }));
    await userEvent.keyboard('31');
    await waitFor(() => expect(typed(group('배송일'))).toBe('20261231'));
    await expect(typed(group('วันจัดส่ง'))).toBe('31122569');
  }),
};
