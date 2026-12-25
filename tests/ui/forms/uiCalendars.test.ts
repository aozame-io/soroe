/** What a calendar shows of its days, and what the fields for dates say. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { open, standInForPopovers } from '../../chooseLists';
import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const calendars = await import('../../../packages/ui/jsx/lib/calendars');
const dates = await import('../../../packages/ui/jsx/lib/dates');
const { inputOf, keepTyped, tellChange } = await import('../../../packages/ui/jsx/lib/input');

beforeEach(standInForPopovers);
afterEach(clear);

const MONTH = {
  locale: 'en',
  today: '2026-12-22',
  previousLabel: 'Back',
  nextLabel: 'On',
  weekStart: 0 as const,
};
const cell = (day: string): HTMLElement => one(`[data-day="${day}"]`);
/** The days of December 2026 that have a class. */
const daysWith = (name: string): number[] =>
  all(`.${name}`).map((el) => Number(el.dataset['day']?.slice(8)));

describe('a calendar', () => {
  const props = { ...MONTH, value: undefined, onChange: mock() };
  test('is a grid whose title is read when the month changes', async () => {
    draw(ui.Calendar, props);
    expect(all('thead th[scope="col"]')).toHaveLength(7);
    expect(one('thead th').getAttribute('aria-label')).toBe('Sunday');
    expect(cell('2026-12-01').getAttribute('role')).toBe('gridcell');
    expect(one('[aria-live="polite"]').textContent).toBe('December 2026');
    expect(one('[role="grid"]').getAttribute('aria-labelledby')).toBe(one('[aria-live]').id);
    named('On').click();
    await waitFor(() => one('[aria-live="polite"]').textContent === 'January 2027');
  });
  test('marks today, and the day that is chosen', () => {
    draw(ui.Calendar, { ...props, value: '2026-12-24' });
    expect(daysWith('is-today')).toEqual([22]);
    expect([daysWith('is-selected'), daysWith('is-end')]).toEqual([[24], [24]]);
  });
  test('its buttons are off only where no day of that month can be chosen', () => {
    const off = (): (string | null)[] =>
      ['Back', 'On'].map((name) => named(name).getAttribute('aria-disabled'));
    draw(ui.Calendar, props);
    expect(off()).toEqual([null, null]);
    draw(ui.Calendar, { ...props, min: '2026-12-01', max: '2027-01-01' });
    expect(off()).toEqual(['true', null]);
    draw(ui.Calendar, { ...props, min: '2026-11-30', max: '2026-12-31' });
    expect(off()).toEqual([null, 'true']);
  });
  test('leaves the shortcuts and the keys it does not know', () => {
    draw(ui.Calendar, props);
    const isTaken = (key: string, more: KeyboardEventInit = {}): boolean => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
      cell('2026-12-22').dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(isTaken('Tab')).toBe(false);
    [{ altKey: true }, { ctrlKey: true }, { metaKey: true }].forEach((more) => {
      expect(isTaken('ArrowLeft', more)).toBe(false);
    }); // the browser goes back with Alt
    expect(isTaken('ArrowLeft')).toBe(true);
  });
});

describe('a calendar for a range', () => {
  const props = { ...MONTH, hints: ['First', 'Last'] as const, onChange: mock() };
  test('marks the days from one end to the other, and the two ends', () => {
    draw(ui.RangeCalendar, { ...props, value: { start: '2026-12-08', end: '2026-12-11' } });
    expect(daysWith('is-selected')).toEqual([8, 9, 10, 11]);
    expect(daysWith('is-end')).toEqual([8, 11]);
  });
  test('with one end missing, only the other shows', () => {
    draw(ui.RangeCalendar, { ...props, value: { start: '2026-12-08', end: undefined } });
    expect([daysWith('is-selected'), daysWith('is-end')]).toEqual([[8], [8]]);
    draw(ui.RangeCalendar, { ...props, value: { start: undefined, end: '2026-12-08' } });
    expect(daysWith('is-selected')).toEqual([]);
  });
  test('while the second day is chosen, the old range does not show', async () => {
    draw(ui.RangeCalendar, { ...props, value: { start: '2026-12-08', end: '2026-12-11' } });
    cell('2026-12-20').click();
    await waitFor(() => daysWith('is-selected').length === 1);
    expect([daysWith('is-selected'), daysWith('is-end')]).toEqual([[20], [20]]);
    cell('2026-12-18').dispatchEvent(new MouseEvent('mouseenter'));
    await waitFor(() => daysWith('is-selected').length === 3);
    expect(daysWith('is-end')).toEqual([18, 20]);
  });
  test('the same day twice is a range of one day', async () => {
    const onChange = mock();
    draw(ui.RangeCalendar, { ...props, onChange, value: { start: undefined, end: undefined } });
    cell('2026-12-20').click();
    await waitFor(() => one('[role="status"]').textContent === 'Last');
    cell('2026-12-20').click();
    expect(onChange.mock.calls).toEqual([[{ start: '2026-12-20', end: '2026-12-20' }]]);
    await waitFor(() => one('[role="status"]').textContent === 'First');
  });
});

describe('the fields', () => {
  const states = (el: HTMLElement): (string | boolean | null)[] => [
    (el as HTMLInputElement).disabled,
    (el as HTMLInputElement).required,
    el.getAttribute('aria-invalid') === 'true',
    el.getAttribute('aria-describedby'),
  ];
  const type = (el: HTMLElement, value: string): void => {
    (el as HTMLInputElement).value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const said = {
    disabled: true,
    required: true,
    invalid: true,
    'aria-describedby': 'hint',
  } as const;

  test('are those of the browser, with what is chosen in them', () => {
    const props = { 'aria-label': 'When', onChange: mock() };
    draw(ui.DateField, { ...props, value: '2026-12-22' });
    expect(one('input').getAttribute('type')).toBe('date');
    expect((one('input') as HTMLInputElement).value).toBe('2026-12-22');
    draw(ui.TimeField, { ...props, value: '09:30' });
    expect(one('input').getAttribute('type')).toBe('time');
    expect((one('input') as HTMLInputElement).value).toBe('09:30');
  });
  test('one with a calendar is plain, unless it is said', () => {
    const props = { ...MONTH, openLabel: 'Open', value: '2026-12-22', onChange: mock() };
    // A date is typed in parts. What belongs to the whole of it is on the first one
    draw(ui.DatePicker, { ...props, 'aria-label': 'Day' });
    expect(states(named('month Day'))).toEqual([false, false, false, null]);
    expect(all('input[type="hidden"]')).toEqual([]);
    draw(ui.DatePicker, { ...props, ...said, 'aria-label': 'Day', id: 'day', name: 'when' });
    expect(states(named('month Day'))).toEqual([true, true, true, 'hint']);
    expect(named('month Day').id).toBe('day');
    expect(one('input[type="hidden"]').getAttribute('name')).toBe('when');
    expect(one('button[aria-label="Open"]').hasAttribute('disabled')).toBe(true);
  });
  test('the two of a range say the same, and are wrong together', () => {
    const labels = { openLabel: 'Open', endLabels: ['From', 'To'], hints: ['1', '2'] } as const;
    const props = { ...MONTH, ...labels, onChange: mock() };
    const both = () => [states(named('month From')), states(named('month To'))];
    const plain = [false, false, false, null];
    draw(ui.DateRangePicker, { ...props, value: { start: '2026-12-22', end: '2026-12-22' } });
    expect(both()).toEqual([plain, plain]);
    draw(ui.DateRangePicker, { ...props, value: { start: '2026-12-22', end: undefined } });
    expect(both()).toEqual([plain, plain]);
    draw(ui.DateRangePicker, { ...props, ...said, value: { start: undefined, end: undefined } });
    const all4 = [true, true, true, 'hint'];
    expect(both()).toEqual([all4, all4]);
  });
  test('a day from the calendar closes it', () => {
    const onChange = mock();
    const props = { ...MONTH, openLabel: 'Open', value: '2026-12-22', onChange };
    draw(ui.DatePicker, { ...props, 'aria-label': 'Day' });
    const panel = one('[role="dialog"]');
    panel.showPopover();
    cell('2026-12-24').click();
    expect(onChange.mock.calls).toEqual([['2026-12-24']]);
    expect(open.has(panel)).toBe(false);
  });
  test('setting the value that a field has changes nothing in it', () => {
    const onChange = mock();
    draw(ui.DateField, { 'aria-label': 'Day', value: undefined, onChange });
    const own = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const set = spyOn(own as { set: (value: string) => void }, 'set');
    const define = spyOn(Object, 'getOwnPropertyDescriptor');
    define.mockImplementation((_of, name) => (name === 'value' ? own : undefined));
    const input = document.createElement('input');
    keepTyped(input);
    define.mockRestore();
    input.value = '';
    Object.assign(input, { value: undefined });
    expect(set).not.toHaveBeenCalled(); // an unfinished date also has the value ''
    input.value = 'x';
    input.value = 'x';
    expect(set.mock.calls).toEqual([['x']]);
    expect(input.value).toBe('x');
    const redefined = spyOn(Object, 'defineProperty');
    keepTyped(input); // each keystroke does it again
    const times = redefined.mock.calls.length;
    redefined.mockRestore();
    expect(times).toBe(0);
    type(named('Day'), '2026-01-02');
    expect(onChange.mock.calls).toEqual([['2026-01-02']]);
    // From then on the field keeps what is typed
    expect(Object.hasOwn(named('Day'), 'value')).toBe(true);
  });
  test('a button in a field finds it, and both events are heard around it', () => {
    const row = document.createElement('p');
    row.innerHTML = '<input><button></button>';
    const [input, button] = row.children;
    expect(inputOf({ currentTarget: button })).toBe(input as HTMLInputElement);
    expect(inputOf({ currentTarget: input })).toBe(input as HTMLInputElement);
    expect(inputOf({ currentTarget: null })).toBeNull();
    expect(inputOf({ currentTarget: document.createElement('b') })).toBeNull();
    const heard: string[] = [];
    ['input', 'change'].forEach((name) => {
      row.addEventListener(name, (e) => void heard.push(e.type));
    });
    tellChange(input as HTMLInputElement);
    expect(heard).toEqual(['input', 'change']);
  });
});

describe('the days', () => {
  test('the first year ends where it begins, and the ends themselves are in it', () => {
    expect(dates.addDays('0001-01-02', -1)).toBe('0001-01-01');
    expect(dates.addDays('0002-01-01', -1)).toBe('0001-12-31');
    expect(dates.addDays('0001-06-15', 1)).toBe('0001-06-16');
    expect(calendars.addMonths('0001-02-05', -1)).toBe('0001-01-05');
    expect(calendars.addMonths('0001-01-05', 0)).toBe('0001-01-05');
    expect(calendars.addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });
  test('the week begins as the browser says, if it does', () => {
    const says = (info: unknown): number => {
      const week = spyOn(Intl, 'Locale');
      week.mockImplementation((() => ({ weekInfo: info })) as never);
      const first = dates.weekStartOf('xx');
      week.mockRestore();
      return first;
    };
    expect([{ firstDay: 1 }, { firstDay: 7 }, { firstDay: 6 }].map(says)).toEqual([1, 0, 6]);
    expect([undefined, null, {}, 'firstDay'].map(says)).toEqual([0, 0, 0, 0]);
  });
});
