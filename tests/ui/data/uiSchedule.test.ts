/** Events on their days and hours. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ScheduleEvent, ScheduleProps } from '../../../packages/ui/jsx/index';
import { setupDom } from '../../dom';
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

describe('the schedule', () => {
  const show = (more: Partial<Props> = {}) => {
    const on = {
      onDayChange: mock((_day: string): void => undefined),
      onViewChange: mock((_view: string): void => undefined),
      onOpen: mock((_event: Event): void => undefined),
      onCreate: mock((_times: { start: string; end: string }): void => undefined),
    };
    const props: Props = {
      label: 'Mine',
      events: EVENTS,
      day: '2026-12-22',
      view: 'week',
      today: '2026-12-22',
      locale: 'en-US',
      ...on,
      ...more,
    };
    draw<Props>(ui.Schedule<Event>, props);
    return on;
  };
  const texts = (selector: string) => all(selector).map((el) => el.textContent);

  test('a week is a group with a bar and seven days, each named in full', () => {
    show();
    expect(named('Mine').getAttribute('role')).toBe('group');
    expect([named('Mine').lang, named('Mine').dir]).toEqual(['en-US', 'ltr']);
    expect(one('[aria-live]').textContent).toBe('Dec 20 – 26, 2026');
    expect(all('section').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Sunday, December 20, 2026',
      'Monday, December 21, 2026',
      'Tuesday, December 22, 2026',
      'Wednesday, December 23, 2026',
      'Thursday, December 24, 2026',
      'Friday, December 25, 2026',
      'Saturday, December 26, 2026',
    ]);
    expect(texts('.soroe-weekday')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(all('section.is-weekend').map((el) => el.dataset['day'])).toEqual([
      '2026-12-20',
      '2026-12-26',
    ]);
    expect(texts('[aria-current="date"]')).toEqual(['22']);
    expect(texts('input[type="radio"] + *')).toEqual(['Month', 'Week', 'Day']);
  });
  test('whole days are on top, the others at their hours, side by side where they overlap', () => {
    show();
    const tuesday = one('[data-day="2026-12-22"]');
    expect(
      [...tuesday.querySelectorAll('[aria-label="All day"] li')].map((el) => el.textContent),
    ).toEqual(['Trip']);
    const timed = [...tuesday.querySelectorAll<HTMLElement>('.is-timed')];
    expect(timed.map((el) => el.textContent)).toEqual([
      'Review 10:00 AM – 11:30 AM',
      'Call 10:30 AM – 11:00 AM',
      'Lunch 12:00 PM – 1:00 PM',
    ]);
    expect(
      timed.map(({ style }) => [style.top, style.height, style.insetInlineStart, style.width]),
    ).toEqual([
      // Of the 24 hours that the night of Wednesday makes it show
      ['41.667%', '6.25%', '0%', '50%'],
      ['43.75%', '2.083%', '50%', '50%'],
      ['50%', '4.167%', '0%', '100%'],
    ]);
    expect(timed.map((el) => el.className.includes('is-accent'))).toEqual([true, false, true]);
    expect(one('.is-success').textContent).toBe('Trip');
  });
  test('an event past the hours adds its hours; over midnight it says the end it has that day', () => {
    show();
    // 8 to 18 asked for, and the night goes from 0 to 24
    expect(texts('.soroe-hour')).toHaveLength(23);
    expect(texts('.soroe-hour').slice(0, 2)).toEqual(['1 AM', '2 AM']);
    expect(texts('[data-day="2026-12-23"] .is-timed')).toEqual(['Night 11:00 PM –']);
    expect(texts('[data-day="2026-12-24"] .is-timed')).toEqual(['Night – 1:00 AM']);
  });
  test('the time it is has a line on its day, within the hours', () => {
    show({ now: '2026-12-22T12:00', events: [] });
    const [line] = all('.soroe-now');
    expect([line?.style.top, line?.closest('section')?.dataset['day']]).toEqual([
      '40%',
      '2026-12-22',
    ]);
    show({ now: '2026-12-22T20:00', events: [] });
    expect(all('.soroe-now')).toEqual([]);
    show({ now: '2026-12-29T12:00', events: [] });
    expect(all('.soroe-now')).toEqual([]);
  });
  test('the bar steps by the view, and goes to today', () => {
    const on = show({ day: '2026-12-10' });
    named('Previous week').click();
    named('Next week').click();
    one('.soroe-bar > button').click();
    expect(on.onDayChange.mock.calls).toEqual([['2026-12-03'], ['2026-12-17'], ['2026-12-22']]);
    const month = show({ view: 'month' });
    named('Next month').click();
    expect(month.onDayChange.mock.calls).toEqual([['2027-01-22']]);
    const day = show({ view: 'day', previousLabel: 'Back', nextLabel: 'On', todayLabel: 'Now' });
    named('Back').click();
    named('On').click();
    expect(day.onDayChange.mock.calls).toEqual([['2026-12-21'], ['2026-12-23']]);
    expect(one('.soroe-bar > button').textContent).toBe('Now');
    show({ view: 'day' });
    expect([named('Previous day'), named('Next day')]).toHaveLength(2);
  });
  test('the switch changes the view; the number of a day leads to that day', () => {
    const on = show({ viewLabel: 'Show' });
    expect(named('Show').getAttribute('role')).toBe('radiogroup');
    all('input[type="radio"]')[0]?.click();
    expect(on.onViewChange.mock.calls).toEqual([['month']]);
    one('button[aria-label="Wednesday, December 23, 2026"]').click();
    expect(on.onDayChange.mock.calls).toEqual([['2026-12-23']]);
    expect(on.onViewChange.mock.calls[1]).toEqual(['day']);
  });
  test('an event is a button that opens it; the button of a day adds to that day', () => {
    const on = show({ addLabel: (day) => `New on ${day}` });
    one('[data-event="call"]').click();
    expect(on.onOpen.mock.calls[0]?.[0].id).toBe('call');
    named('New on Tuesday, December 22, 2026').click();
    expect(on.onCreate.mock.calls).toEqual([[{ start: '2026-12-22', end: '2026-12-22' }]]);
  });
  test('a press on a free hour asks for an hour from the half hour there', () => {
    const on = show({ events: [] });
    const hours = one('[data-day="2026-12-22"] ul.soroe-hours');
    hours.getBoundingClientRect = () => new DOMRect(0, 100, 80, 600);
    const press = (target: HTMLElement, clientY: number): void => {
      target.dispatchEvent(Object.assign(new Event('click', { bubbles: true }), { clientY }));
    };
    press(hours, 260);
    press(hours, 699);
    // A press on a line, or on an event, is not one on a free hour
    press(one('[data-day="2026-12-22"] .soroe-line'), 260);
    hours.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
    press(hours, 50);
    expect(on.onCreate.mock.calls).toEqual([
      [{ start: '2026-12-22T10:30', end: '2026-12-22T11:30' }],
      [{ start: '2026-12-22T17:30', end: '2026-12-22T18:00' }],
      [{ start: '2026-12-22T08:00', end: '2026-12-22T09:00' }],
    ]);
  });
  test('without the callbacks it only shows: no switch, no buttons in it', () => {
    draw<Props>(ui.Schedule<Event>, {
      label: 'Mine',
      events: EVENTS,
      day: '2026-12-22',
      view: 'week',
      today: '2026-12-22',
      locale: 'en-US',
      onDayChange: mock((_day: string): void => undefined),
    });
    expect(all('[role="radiogroup"], section button, .is-free')).toEqual([]);
    expect(one('time[aria-current="date"]').getAttribute('datetime')).toBe('2026-12-22');
    expect(all('div.soroe-event.is-timed')).toHaveLength(5);
  });
  test('one day is alone, and its number leads nowhere', () => {
    show({ view: 'day' });
    expect(one('[aria-live]').textContent).toBe('Tuesday, December 22, 2026');
    expect(all('section')).toHaveLength(1);
    expect(all('.soroe-corner time')).toHaveLength(1);
  });
});
