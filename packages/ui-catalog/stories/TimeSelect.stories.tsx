/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { FormField, MonthSelect, TimeSelect, type TimeSelectProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A time of the day, or a month of a year, out of lists of the browser.
 *
 * - `TimeSelect` offers the times from `min` to `max`, every `step` minutes: opening hours, a slot to
 *   book. For any time to the minute, use `TimeField`
 * - `MonthSelect` is a list of months and a list of years: the month a card ends. For a day, use
 *   `DatePicker`
 * - The values are `09:30` and `2026-03` in every language. The words in the lists follow the `locale`
 */
const meta: Meta<TimeSelectProps> = {
  title: 'Components/TimeSelect',
  component: TimeSelect,
  subcomponents: { MonthSelect },
  args: {
    'aria-label': 'Opens at',
    min: '08:00',
    max: '12:00',
    step: 30,
    defaultValue: '09:30',
    locale: 'en-US',
  },
};
export default meta;

export const Default: StoryObj<TimeSelectProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const list = canvas.getByRole('combobox', { name: 'Opens at' });
    await expect(list).toHaveValue('09:30');
    await userEvent.selectOptions(list, '11:00 AM');
    await expect(list).toHaveValue('11:00');
  }),
};
/** With a `placeholder`, no time is chosen at first. */
export const NoneChosen: StoryObj<TimeSelectProps> = {
  args: { defaultValue: '', placeholder: 'Choose a time' },
};

function CardEnds() {
  const [month, setMonth] = useState<string | undefined>('2027-03');
  return (
    <FormField label="Card ends" hint={month ?? 'Choose both.'}>
      {(control) => (
        <MonthSelect
          {...control}
          name="ends"
          value={month}
          onChange={setMonth}
          min="2026-12"
          max="2031-12"
          locale="en-US"
        />
      )}
    </FormField>
  );
}

/** `MonthSelect`: the value is undefined until both a month and a year are chosen. */
export const Month: StoryObj<TimeSelectProps> = {
  render: () => <CardEnds />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const month = canvas.getByRole('combobox', { name: /Month/u });
    const year = canvas.getByRole('combobox', { name: /Year/u });
    await expect(month).toHaveValue('03');
    await expect(year).toHaveValue('2027');
    await userEvent.selectOptions(year, '2028');
    await expect(canvas.getByText('2028-03')).toBeVisible();
    await userEvent.selectOptions(month, '');
    await expect(canvas.getByText('Choose both.')).toBeVisible();
  }),
};
