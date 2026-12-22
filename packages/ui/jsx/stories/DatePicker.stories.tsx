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
  Grid,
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
 * どれも `locale` に合わせて、年月日の順・区切り・数字・12 時間か 24 時間か・暦が変わります。値はいつも `2026-12-22` と `21:05` です。
 *
 * - 数字は、全角でもその国の数字でも打てる。1 つ打ち終わると、次へ進む。上下の矢印で 1 つずつ動く
 * - 和暦（`ja-JP-u-ca-japanese`）は元号を選んで打つ。平成 31 年 5 月は、令和元年 5 月になる
 * - 中国の旧暦とヘブライ暦は、打つときだけ西暦になる
 * - 年月日の読みは、ブラウザーが持つその言葉のもの。変えるなら `partLabels`
 * - `DateField` と `TimeField` で `locale` を書かないと、ブラウザーの欄になる。並びは使う人の設定に合い、スマホでは OS の選ぶ画面が出る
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
  play: async ({ canvas, userEvent }) => {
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
    await waitFor(() =>
      expect(typed(canvas.getByRole('group', { name: 'From' }))).toBe('12142026'),
    );
    await expect(typed(canvas.getByRole('group', { name: 'To' }))).toBe('12192026');
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};
export const ToType: StoryObj<DatePickerProps> = {
  render: () => <Typed />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'day Birthday' }));
    // `4` can only be April: the year is next
    await userEvent.keyboard('2241985');
    await waitFor(() => expect(canvas.getByText('1985-04-22 09:30')).toBeVisible());
    await userEvent.click(canvas.getByRole('textbox', { name: 'hour Wake me up at' }));
    await userEvent.keyboard('1015');
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'PM');
    await waitFor(() => expect(canvas.getByText('1985-04-22 22:15')).toBeVisible());
  },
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
/** 同じ日と時刻を、国ごとに。どれを変えても、値は 1 つなのでみんな変わる。 */
export const Countries: StoryObj<DatePickerProps> = {
  render: (args) => <Everywhere {...args} />,
  play: async ({ canvas, userEvent }) => {
    const group = (name: string) => canvas.getByRole('group', { name });
    await expect(group('生年月日').querySelector('select')).toHaveValue('Reiwa');
    await userEvent.click(canvas.getByRole('textbox', { name: 'Tag Lieferung' }));
    await userEvent.keyboard('31');
    await waitFor(() => expect(typed(group('배송일'))).toBe('20261231'));
    await expect(typed(group('วันจัดส่ง'))).toBe('31122569');
  },
};
