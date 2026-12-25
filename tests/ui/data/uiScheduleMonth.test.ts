/** The month of a schedule. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ScheduleEvent, ScheduleProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

type Event = ScheduleEvent;
type Props = ScheduleProps<Event>;

const event = (id: string, start: string, end: string): Event => ({ id, title: id, start, end });

const EVENTS: Event[] = [
  { id: 'trip', title: 'Trip', start: '2026-12-21', end: '2026-12-22', tone: 'success' },
  event('Review', '2026-12-22T10:00', '2026-12-22T11:30'),
  {
    id: 'call',
    title: 'Call',
    start: '2026-12-22T10:30',
    end: '2026-12-22T11:00',
    tone: 'neutral',
  },
  event('Lunch', '2026-12-22T12:00', '2026-12-22T13:00'),
  event('Night', '2026-12-23T23:00', '2026-12-24T01:00'),
];

describe('the month of a schedule', () => {
  const many = [1, 2, 3, 4, 5].map((n) =>
    event(`E${String(n)}`, `2026-12-22T1${String(n)}:00`, `2026-12-22T1${String(n)}:30`),
  );
  const show = (more: Partial<Props> = {}) => {
    const on = {
      onDayChange: mock((_day: string): void => undefined),
      onViewChange: mock((_view: string): void => undefined),
      onOpen: mock((_event: Event): void => undefined),
      onCreate: mock((_times: { start: string; end: string }): void => undefined),
    };
    draw<Props>(ui.Schedule<Event>, {
      label: 'Mine',
      events: [...EVENTS, ...many],
      day: '2026-12-22',
      view: 'month',
      today: '2026-12-22',
      locale: 'en-US',
      ...on,
      ...more,
    });
    return on;
  };
  const cell = (day: string) => one(`td[data-day="${day}"]`);
  const texts = (root: HTMLElement, selector: string) =>
    [...root.querySelectorAll(selector)].map((el) => el.textContent);

  test('is six weeks under the names of the days, with the days around the month marked', () => {
    show();
    expect(one('[aria-live]').textContent).toBe('December 2026');
    expect(all('thead th').map((el) => [el.textContent, el.getAttribute('aria-label')])[0]).toEqual(
      ['Sun', 'Sunday'],
    );
    expect(all('tbody tr')).toHaveLength(6);
    expect(all('td.is-outside').map((el) => el.dataset['day'])).toHaveLength(11);
    expect(cell('2026-11-29').classList.contains('is-outside')).toBe(true);
    expect(cell('2026-12-26').classList.contains('is-weekend')).toBe(true);
    expect(texts(cell('2026-12-22'), '[aria-current="date"]')).toEqual(['22']);
  });
  test('a day shows its first events, the long ones without a time, and counts the rest', () => {
    const on = show();
    expect(texts(cell('2026-12-22'), 'li')).toEqual(['Trip', '10:00 AM Review', '7 more']);
    expect(texts(cell('2026-12-21'), 'li')).toEqual(['Trip']);
    expect(texts(cell('2026-12-24'), 'li')).toEqual(['Night']);
    cell('2026-12-22').querySelector<HTMLElement>('button.soroe-more')?.click();
    expect([on.onDayChange.mock.calls, on.onViewChange.mock.calls]).toEqual([
      [['2026-12-22']],
      [['day']],
    ]);
  });
  test('`most` and `moreText` say how many, and how the rest is counted', () => {
    show({ most: 9, moreText: (count) => `+${String(count)}` });
    expect(texts(cell('2026-12-22'), 'li')).toHaveLength(9);
    show({ most: 5, moreText: (count) => `+${String(count)}` });
    expect(texts(cell('2026-12-22'), 'li').at(-1)).toBe('+5');
  });
  test('its buttons open an event, add to a day and lead to a day', () => {
    const on = show();
    cell('2026-12-21').querySelector<HTMLElement>('[data-event="trip"]')?.click();
    expect(on.onOpen.mock.calls[0]?.[0].id).toBe('trip');
    named('Add on Monday, December 21, 2026').click();
    expect(on.onCreate.mock.calls).toEqual([[{ start: '2026-12-21', end: '2026-12-21' }]]);
    one('button[aria-label="Monday, December 21, 2026"]').click();
    expect(on.onDayChange.mock.calls).toEqual([['2026-12-21']]);
  });
  test('with one view only, the rest is counted in words, and the numbers are no buttons', () => {
    draw<Props>(ui.Schedule<Event>, {
      label: 'Mine',
      events: [...EVENTS, ...many],
      day: '2026-12-22',
      view: 'month',
      today: '2026-12-22',
      locale: 'en-US',
      onDayChange: mock((_day: string): void => undefined),
    });
    expect(all('td button')).toEqual([]);
    expect(one('span.soroe-more').textContent).toBe('7 more');
  });
  test('the locale says the words, the first day of the week and the clock', async () => {
    show({ locale: 'ja-JP', weekStart: 1 });
    await flush();
    expect(one('[aria-live]').textContent).toBe('2026年12月');
    expect(all('thead th')[0]?.textContent).toBe('月');
    expect(texts(cell('2026-12-22'), 'li')[1]).toBe('10:00 Review');
    expect(all('input[type="radio"] + *').map((el) => el.textContent)).toEqual(['月', '週', '日']);
    show({ locale: 'ar-EG' });
    expect(named('Mine').dir).toBe('rtl');
  });
});
