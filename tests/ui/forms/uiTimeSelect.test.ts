/** A time out of a list, and a month of a year out of two. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { timesBetween, timeWords, monthWords, partsOfMonth, yearsBetween } =
  await import('../../../packages/ui/jsx/lib/timeSteps');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

describe('the times of a list', () => {
  test('go from the first to the last, a step apart, and stop before a time past the last', () => {
    expect(timesBetween('09:00', '10:30', 30)).toEqual(['09:00', '09:30', '10:00', '10:30']);
    expect(timesBetween('09:00', '10:00', 45)).toEqual(['09:00', '09:45']);
    expect(timesBetween('23:30', '23:59', 15)).toEqual(['23:30', '23:45']);
  });
  test('a part of a minute in the step is left out', () => {
    expect(timesBetween('09:00', '09:02', 1.9)).toEqual(['09:00', '09:01', '09:02']);
  });
  test('there are none for what is no time, for a last before the first, or for no step', () => {
    expect(timesBetween('9:00', '10:00', 30)).toEqual([]);
    expect(timesBetween('09:00', '24:00', 30)).toEqual([]);
    expect(timesBetween('10:00', '09:00', 30)).toEqual([]);
    expect(timesBetween('09:00', '10:00', 0)).toEqual([]);
    expect(timesBetween('09:00', '10:00', Number.NaN)).toEqual([]);
  });
  test('are written as the country writes them; what is no time stays as it is', () => {
    expect(timeWords('en-US')('09:30').replaceAll(/\s/gu, ' ')).toBe('9:30 AM');
    expect(timeWords('de-DE')('21:05')).toBe('21:05');
    expect(timeWords('en-US')('soon')).toBe('soon');
  });
});

describe('a month of a year in words', () => {
  test('English puts the month first, Japanese and Chinese the year', () => {
    expect(monthWords('en-US').isYearFirst).toBe(false);
    expect([monthWords('ja').isYearFirst, monthWords('zh-Hans').isYearFirst]).toEqual([true, true]);
  });
  test('has the twelve months, the year and the names of both lists in the language', () => {
    const en = monthWords('en-US');
    expect([en.months.length, en.months[0], en.months[11], en.year(2027)]).toEqual([
      12,
      'January',
      'December',
      '2027',
    ]);
    expect(en.names).toEqual({ month: 'Month', year: 'Year' });
    const ja = monthWords('ja');
    expect([ja.months[2], ja.year(2027), ja.names.month]).toEqual(['3月', '2027年', '月']);
  });
  test('the parts of a value are its year and month, or neither', () => {
    expect(partsOfMonth('2027-03')).toEqual({ year: '2027', month: '03' });
    [undefined, '', '2027-13', '2027-3', '27-03', '2027-03-01'].forEach((none) => {
      expect(partsOfMonth(none)).toEqual({ year: '', month: '' });
    });
  });
  test('the years go from that of the first month to that of the last', () => {
    expect(yearsBetween('2026-12', '2029-01')).toEqual([2026, 2027, 2028, 2029]);
    expect(yearsBetween('2026-01', '2026-12')).toEqual([2026]);
    expect(yearsBetween('2027-01', '2026-12')).toEqual([]);
    expect(yearsBetween('soon', '2026-12')).toEqual([]);
  });
});

const lists = (): HTMLSelectElement[] => all('select') as HTMLSelectElement[];
const choose = (list: HTMLSelectElement | undefined, value: string): void => {
  if (list === undefined) throw new Error('no list');
  list.value = value;
  list.dispatchEvent(new Event('change', { bubbles: true }));
  list.dispatchEvent(new Event('input', { bubbles: true }));
};
const options = (list: HTMLSelectElement | undefined): [string, string][] =>
  [...(list?.options ?? [])].map((option) => [option.value, option.textContent]);

describe('a time out of a list', () => {
  const range = { min: '09:00', max: '10:00', step: 30, locale: 'de-DE', 'aria-label': 'Opens at' };
  test('is a list of the browser with the times as values, written as the locale writes them', () => {
    draw(ui.TimeSelect, { ...range, name: 'opens', className: 'mine' });
    const [list] = lists();
    expect(options(list)).toEqual([
      ['09:00', '9:00'],
      ['09:30', '9:30'],
      ['10:00', '10:00'],
    ]);
    expect([list?.name, list?.getAttribute('aria-label'), list?.className]).toEqual([
      'opens',
      'Opens at',
      'soroe-input mine',
    ]);
  });
  test('the time that is chosen at first is kept here, and a choice is told as before', async () => {
    const onChange = mock();
    draw(ui.TimeSelect, { ...range, defaultValue: '09:30', onChange });
    expect(lists()[0]?.value).toBe('09:30');
    choose(lists()[0], '10:00');
    await flush(40);
    expect(lists()[0]?.value).toBe('10:00');
    expect(onChange).toHaveBeenCalled();
  });
  test('a time of the app wins over its own', async () => {
    draw(ui.TimeSelect, { ...range, value: '10:00', defaultValue: '09:00' });
    expect(lists()[0]?.value).toBe('10:00');
    choose(lists()[0], '09:30');
    await flush(40);
    expect(lists()[0]?.value).toBe('10:00');
  });
  test('with a placeholder there is a first option without a time, chosen while there is none', () => {
    draw(ui.TimeSelect, { ...range, placeholder: 'Choose a time' });
    expect(options(lists()[0])[0]).toEqual(['', 'Choose a time']);
    expect(lists()[0]?.value).toBe('');
  });
  test('without a range it offers the whole day, every half hour', () => {
    draw(ui.TimeSelect, { 'aria-label': 'Time', locale: 'de-DE' });
    expect(lists()[0]?.options).toHaveLength(48);
  });
});

describe('a month of a year', () => {
  const range = { min: '2026-11', max: '2028-02', locale: 'en-US' };
  test('is a list of months and a list of years, in the order of the language', () => {
    draw(ui.MonthSelect, {
      ...range,
      value: '2027-03',
      onChange: mock(),
      'aria-label': 'Card ends',
    });
    const [month, year] = lists();
    expect([month?.value, year?.value]).toEqual(['03', '2027']);
    expect(options(year)).toEqual([
      ['', 'Year'],
      ['2026', '2026'],
      ['2027', '2027'],
      ['2028', '2028'],
    ]);
    expect(options(month).slice(0, 2)).toEqual([
      ['', 'Month'],
      ['01', 'January'],
    ]);
    expect([month?.getAttribute('aria-label'), year?.getAttribute('aria-label')]).toEqual([
      'Month Card ends',
      'Year Card ends',
    ]);
    clear();
    draw(ui.MonthSelect, { ...range, locale: 'ja', value: '2027-03', onChange: mock() });
    expect(lists().map((list) => list.value)).toEqual(['2027', '03']);
  });
  test('a choice tells the month; taking one of the two away tells that there is none', async () => {
    const onChange = mock((_value: string | undefined): void => undefined);
    draw(ui.MonthSelect, { ...range, value: '2027-03', onChange });
    choose(lists()[0], '11');
    choose(lists()[1], '');
    expect(onChange.mock.calls).toEqual([['2027-11'], [undefined]]);
    await flush(40);
  });
  test('with no value, one choice is kept until the other is made', async () => {
    const onChange = mock((_value: string | undefined): void => undefined);
    draw(ui.MonthSelect, { ...range, value: undefined, onChange });
    expect(lists().map((list) => list.value)).toEqual(['', '']);
    choose(lists()[1], '2027');
    await flush(40);
    expect(lists().map((list) => list.value)).toEqual(['', '2027']);
    choose(lists()[0], '05');
    expect(onChange.mock.calls).toEqual([[undefined], ['2027-05']]);
  });
  test('the months before the first and after the last cannot be chosen in their years', () => {
    draw(ui.MonthSelect, { ...range, value: '2026-12', onChange: mock() });
    const off = (): string[] =>
      [...(lists()[0]?.options ?? [])].filter((o) => o.disabled).map((o) => o.value);
    expect(off()).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']);
    clear();
    draw(ui.MonthSelect, { ...range, value: '2028-01', onChange: mock() });
    expect(off()).toEqual(['03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    clear();
    draw(ui.MonthSelect, { ...range, value: undefined, onChange: mock() });
    expect(off()).toEqual([]);
  });
  test('in a form field, the first list has its id and both are named by its label and by themselves', () => {
    draw(ui.MonthSelect, {
      ...range,
      id: 'ends',
      'aria-describedby': 'ends-hint',
      invalid: true,
      required: true,
      name: 'ends',
      value: '2027-03',
      onChange: mock(),
      className: 'mine',
    });
    const [month, year] = lists();
    expect([month?.id, year?.id]).toEqual(['ends', '']);
    expect([month?.getAttribute('aria-labelledby'), year?.getAttribute('aria-labelledby')]).toEqual(
      ['ends-month ends-label', 'ends-year ends-label'],
    );
    expect(one('#ends-month').getAttribute('aria-label')).toBe('Month');
    expect([
      month?.getAttribute('aria-describedby'),
      year?.getAttribute('aria-describedby'),
    ]).toEqual(['ends-hint', null]);
    expect([month?.getAttribute('aria-invalid'), month?.required, year?.required]).toEqual([
      'true',
      true,
      true,
    ]);
    const sent = one('input[type="hidden"]') as HTMLInputElement;
    expect([sent.name, sent.value]).toEqual(['ends', '2027-03']);
    expect(one('.soroe-month-select').classList.contains('mine')).toBe(true);
  });
  test('off, neither list can be used and nothing is sent', () => {
    draw(ui.MonthSelect, {
      ...range,
      name: 'ends',
      disabled: true,
      value: '2027-03',
      onChange: mock(),
    });
    expect(lists().map((list) => list.disabled)).toEqual([true, true]);
    expect((one('input[type="hidden"]') as HTMLInputElement).disabled).toBe(true);
  });
});
