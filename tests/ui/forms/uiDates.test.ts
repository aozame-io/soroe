/** The calendars and the fields for dates and times: what the keys and the pointer do. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { get, press, standInForPopovers } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');
const dates = await import('../../../packages/ui/jsx/lib/dates');
const calendars = await import('../../../packages/ui/jsx/lib/calendars');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const LABELS = { locale: 'en', today: '2026-12-22', previousLabel: 'Back', nextLabel: 'On' };
const cell = (day: string): HTMLElement => get(`[data-day="${day}"]`);
const at = (): string | undefined => get('[data-day][tabindex="0"]').dataset['day'];
const selected = (): (string | undefined)[] =>
  [...document.querySelectorAll<HTMLElement>('[aria-selected="true"]')].map(
    (el) => el.dataset['day'],
  );
const click = async (selector: string): Promise<void> => {
  get(selector).click();
  await flush(60);
};

test('the keys of a calendar', () => {
  const from = '2026-12-22'; // a Tuesday
  const to = (key: string, shift = false, rtl = false): string | undefined =>
    calendars.dayAt(key, from, { shift, rtl, weekStart: 1 });
  expect(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map((key) => to(key))).toEqual([
    '2026-12-21',
    '2026-12-23',
    '2026-12-15',
    '2026-12-29',
  ]);
  expect([to('ArrowLeft', false, true), to('ArrowDown', false, true)]).toEqual([
    '2026-12-23',
    '2026-12-29',
  ]);
  expect([to('Home'), to('End')]).toEqual(['2026-12-21', '2026-12-27']);
  expect([to('PageUp'), to('PageDown')]).toEqual(['2026-11-22', '2027-01-22']);
  expect([to('PageUp', true), to('PageDown', true)]).toEqual(['2025-12-22', '2027-12-22']);
  expect(to('a')).toBeUndefined();
});

test('the days stay in the years a date field has', () => {
  expect(dates.addDays('0001-01-01', -1)).toBe('0001-01-01');
  expect(dates.addDays('9999-12-31', 1)).toBe('9999-12-31');
  expect(calendars.addMonths('0001-01-05', -1)).toBe('0001-01-01');
  expect(calendars.addMonths('9999-12-05', 1)).toBe('9999-12-31');
  expect(dates.within('2026-01-05', '2026-01-10')).toBe('2026-01-10');
  expect(dates.within('2026-01-05', undefined, '2026-01-01')).toBe('2026-01-01');
  expect(dates.localToday(new Date(2026, 0, 2, 23, 59))).toBe('2026-01-02');
  expect(dates.weekStartOf('en-US')).toBe(0);
  expect([0, 1]).toContain(dates.weekStartOf('de-DE')); // Sunday where the browser does not say
});

describe('a calendar', () => {
  const drawOne = async (props: Partial<Parameters<typeof ui.Calendar>[0]> = {}) => {
    const onChange = mock();
    const App = () => {
      const [value, setValue] = useState<string | undefined>(undefined);
      const change = (day: string): void => {
        onChange(day);
        setValue(day);
      };
      return jsx(ui.Calendar, { ...LABELS, weekStart: 0, ...props, value, onChange: change });
    };
    await draw(jsx(App, {}));
    return onChange;
  };
  test('begins at today, and is one stop for the Tab key', async () => {
    const onChange = await drawOne();
    expect(at()).toBe('2026-12-22');
    expect(document.querySelectorAll('[data-day][tabindex="0"]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-day]')).toHaveLength(31);
    expect(cell('2026-12-22').getAttribute('aria-current')).toBe('date');
    expect(cell('2026-12-22').getAttribute('aria-label')).toBe('Tuesday, December 22, 2026');
    await press(cell('2026-12-22'), 'PageDown', 'x');
    expect(at()).toBe('2027-01-22');
    expect(document.activeElement).toBe(cell('2027-01-22'));
    await press(cell('2027-01-22'), ' ');
    expect(onChange.mock.calls).toEqual([['2027-01-22']]);
    expect(selected()).toEqual(['2027-01-22']);
  });
  test('the buttons turn the months, and leave the focus where it is', async () => {
    await drawOne();
    await click('button[aria-label="Back"]');
    expect(at()).toBe('2026-11-22');
    expect(document.activeElement).not.toBe(cell('2026-11-22'));
    await click('button[aria-label="On"]');
    await click('button[aria-label="On"]');
    expect(at()).toBe('2027-01-22');
  });
  test('days that are off are reached and not chosen, and nothing leads past the ends', async () => {
    const onChange = await drawOne({
      min: '2026-12-20',
      max: '2026-12-25',
      isOff: (day) => day === '2026-12-23',
    });
    await press(cell('2026-12-22'), 'ArrowRight', 'Enter');
    expect(at()).toBe('2026-12-23');
    await click('[data-day="2026-12-26"]');
    expect(onChange).not.toHaveBeenCalled();
    expect(cell('2026-12-26').getAttribute('aria-disabled')).toBe('true');
    await press(cell('2026-12-23'), 'PageDown', 'PageDown');
    expect(at()).toBe('2026-12-25');
    expect(get('button[aria-label="On"]').getAttribute('aria-disabled')).toBe('true');
  });
});

test('a range is chosen from either end', async () => {
  const onChange = mock();
  const App = () => {
    const [value, setValue] = useState<{ start?: string; end?: string }>({});
    return jsx(ui.RangeCalendar, {
      ...LABELS,
      hints: ['First', 'Last'],
      value: { start: value.start, end: value.end },
      onChange: (range) => {
        onChange(range);
        setValue(range);
      },
    });
  };
  await draw(jsx(App, {}));
  expect(get('[role="status"]').textContent).toBe('First');
  expect(selected()).toEqual([]);
  await click('[data-day="2026-12-10"]');
  expect(get('[role="status"]').textContent).toBe('Last');
  cell('2026-12-08').dispatchEvent(new MouseEvent('mouseenter'));
  await flush(60);
  expect(selected()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
  await click('[data-day="2026-12-08"]');
  await click('[data-day="2026-12-01"]');
  await click('[data-day="2026-12-02"]');
  expect(onChange.mock.calls).toEqual([
    [{ start: '2026-12-08', end: '2026-12-10' }],
    [{ start: '2026-12-01', end: '2026-12-02' }],
  ]);
});

describe('the fields', () => {
  const type = (label: string, value: string): void => {
    const input = get(`input[aria-label="${label}"]`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  test('an empty or unfinished one has no value', async () => {
    const onChange = mock();
    const props = { onChange, value: undefined };
    await draw([
      jsx(ui.DateField, { ...props, 'aria-label': 'Day' }),
      jsx(ui.TimeField, { ...props, 'aria-label': 'Time', step: 60 }),
    ]);
    type('Day', '2026-12-22');
    type('Day', '');
    type('Time', '09:30');
    expect(onChange.mock.calls).toEqual([['2026-12-22'], [undefined], ['09:30']]);
  });

  const toggle = async (panel: HTMLElement, isOpen: boolean): Promise<void> => {
    // happy-dom does not know `:popover-open`
    Object.assign(panel, { matches: () => isOpen });
    panel.dispatchEvent(new Event('toggle'));
    await flush(60);
  };
  test('a picker opens at its day, and closes with the choice', async () => {
    standInForPopovers();
    const onChange = mock();
    const props = { ...LABELS, openLabel: 'Open', id: 'day', name: 'day', onChange };
    await draw(jsx(ui.DatePicker, { ...props, value: '2026-11-05' }));
    const panel = get('[role="dialog"]');
    await toggle(panel, true);
    expect(document.activeElement).toBe(cell('2026-11-05'));
    await press(cell('2026-11-05'), 'PageUp', 'Enter');
    expect(onChange.mock.calls).toEqual([['2026-10-05']]);
    await toggle(panel, false);
    expect(at()).toBe('2026-11-05'); // begins at the value again, which did not change here
  });
  test('two dates: one at a time or both, and marked when they are the wrong way round', async () => {
    standInForPopovers();
    const onChange = mock();
    const value = { start: '2026-12-10', end: '2026-12-01' };
    const labels = { openLabel: 'Open', endLabels: ['From', 'To'], hints: ['1', '2'] } as const;
    await draw(jsx(ui.DateRangePicker, { ...LABELS, ...labels, value, onChange }));
    expect(get('input[aria-label="day From"]').getAttribute('aria-invalid')).toBe('true');
    type('day To', '12');
    type('month From', '');
    await click('[data-day="2026-12-20"]');
    await click('[data-day="2026-12-21"]');
    expect(onChange.mock.calls).toEqual([
      [{ start: '2026-12-10', end: '2026-12-12' }],
      [{ start: undefined, end: '2026-12-01' }],
      [{ start: '2026-12-20', end: '2026-12-21' }],
    ]);
  });
});
