/** The timeline of many events: its rows, its bands, and what opens. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { EventTimelineProps, TimelineEvent } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { drawnOf, eventRows, MOST_DOTS } = await import('../../../packages/ui/jsx/lib/eventRows');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(clear);

const event = (at: string, more: Partial<TimelineEvent> = {}): TimelineEvent => ({
  id: at,
  at,
  title: `At ${at}`,
  ...more,
});
const show = async (props: Partial<EventTimelineProps>): Promise<void> => {
  draw(ui.EventTimeline, { label: 'Events', events: [], ...props });
  await flush();
};
/** What is read of each row, with one space between the words. */
const rows = (): string[] =>
  all('ol > li').map((el) => el.textContent.replaceAll(/\s+/gu, ' ').trim());
const heads = (): HTMLElement[] => all('button[aria-expanded]');
const press = (key: string, init: KeyboardEventInit = {}): void => {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
};

const NINE = event('2026-12-22T09:10');
const TEN = event('2026-12-22T10:59');
const EVENING = event('2026-12-22T17:00');

describe('the rows', () => {
  test('are one for each hour with events, and one for all the quiet hours between', async () => {
    await show({ events: [EVENING, TEN, NINE] });
    expect(rows()).toEqual([
      'Tue, Dec 22 9:00 AM 1 1 event',
      '10:00 AM 1 1 event',
      '11:00 AM – 5:00 PM Nothing happened',
      '5:00 PM 1 1 event',
    ]);
  });
  test('name the day again where a new one begins, also after a quiet stretch over midnight', async () => {
    await show({ events: [NINE, event('2026-12-23T00:00'), event('2026-12-25T01:00')] });
    expect(rows().map((row) => row.replace(/ 1 1 event/u, ''))).toEqual([
      'Tue, Dec 22 9:00 AM',
      '10:00 AM – 12:00 AM Nothing happened',
      'Wed, Dec 23 12:00 AM',
      'Dec 23, 1:00 AM – Dec 25, 1:00 AM Nothing happened',
      'Fri, Dec 25 1:00 AM',
    ]);
  });
  test('are days with `unit="day"`, with the year where there is more than one', async () => {
    const days = [event('2026-12-22'), event('2026-12-22T23:59'), event('2026-12-26')];
    await show({ unit: 'day', events: days });
    expect(rows()).toEqual([
      'Tue, Dec 22 2 2 events',
      'Dec 23 – 25 Nothing happened',
      'Sat, Dec 26 1 1 event',
    ]);
    await show({ unit: 'day', events: [...days, event('2027-01-01')] });
    expect(rows()[0]).toStartWith('Tue, Dec 22, 2026');
  });
  test('reach from `from` to `to`, and what is outside is left out', async () => {
    const props = { events: [NINE, TEN, EVENING] };
    await show({ ...props, from: '2026-12-22T10:30', to: '2026-12-22T12:00' });
    expect(rows()).toEqual([
      'Tue, Dec 22 10:00 AM 1 1 event',
      '11:00 AM – 1:00 PM Nothing happened',
    ]);
  });
  test('are not there without an event, a period or a range: `empty` is', async () => {
    await show({ empty: 'All quiet' });
    expect(all('ol')).toHaveLength(0);
    expect(document.body.textContent).toContain('All quiet');
    await show({ empty: undefined as never });
    expect(document.body.textContent).toBe('');
  });
  test('leave out an event or period whose time cannot be read', () => {
    const periods = [{ start: 'soon', end: '2026-12-22T09:00' }];
    expect(eventRows([{ at: 'yesterday' }], periods, { unit: 'hour' })).toEqual([]);
  });
});

describe('the dots', () => {
  test('of a very full row are 60, and the largest are among them', async () => {
    const many = Array.from({ length: 100 }, (_, i) =>
      event('2026-12-22T09:00', { id: String(i), size: i > 97 ? 'l' : 's' }),
    );
    const drawn = drawnOf(many);
    expect(drawn).toHaveLength(MOST_DOTS);
    expect(drawn.slice(-2).map(({ id }) => id)).toEqual(['98', '99']);
    expect(drawn[0]?.id).toBe('0');
    await show({ events: many });
    expect(rows()).toEqual(['Tue, Dec 22 9:00 AM +40 100 100 events']);
    one('button').click();
    await flush();
    expect(all('ul li')).toHaveLength(100);
  });
  test('have the color and shape of their kind, which is named above and in the open row', async () => {
    const kinds = [{ key: 'fix', label: 'Fixed', tone: 'success', shape: 'ring' } as const];
    await show({ events: [{ ...NINE, kind: 'fix', size: 'm', detail: 'All of it' }], kinds });
    expect(one('button .soroe-mark').className).toBe('soroe-mark soroe-size-m is-success is-ring');
    expect(one('.soroe-legend').textContent).toBe('Fixed');
    one('button').click();
    await flush();
    expect(one('.soroe-event').textContent).toBe('9:10 AM At 2026-12-22T09:10 Fixed All of it');
  });
});

describe('the periods', () => {
  const outage = { id: 'o', label: 'Outage', start: '2026-12-22T09:30', end: '2026-12-22T15:15' };
  test('are said where they begin and end, and in the rows between', async () => {
    await show({ events: [EVENING, event('2026-12-22T12:00')], periods: [outage] });
    expect(rows()).toEqual([
      'Tue, Dec 22 9:00 AM Outage from 9:30 AM',
      '10:00 AM – 12:00 PM during Outage Nothing happened',
      '12:00 PM during Outage 1 1 event',
      '1:00 PM – 3:00 PM during Outage Nothing happened',
      '3:00 PM Outage until 3:15 PM',
      '4:00 PM – 5:00 PM Nothing happened',
      '5:00 PM 1 1 event',
    ]);
    const bands = all('.soroe-band');
    expect(bands[0]?.style.insetBlockStart).toBe('calc(var(--row) * 0.500)');
    expect(bands.at(-1)?.style.height).toBe('calc(var(--row) * 0.250)');
    expect(all('button')).toHaveLength(2);
  });
  test('without an end go on to the last row', async () => {
    const { end: _end, ...open } = outage;
    await show({ events: [], periods: [open], to: '2026-12-22T11:00' });
    expect(rows()).toEqual([
      'Tue, Dec 22 9:00 AM Outage from 9:30 AM',
      '10:00 AM – 12:00 PM during Outage Nothing happened',
    ]);
  });
  test('of whole days are over at the end of the last one', async () => {
    const days = { ...outage, start: '2026-12-22', end: '2026-12-23' };
    await show({ unit: 'day', events: [], periods: [days], to: '2026-12-24' });
    expect(rows()).toEqual([
      'Tue, Dec 22 Outage begins',
      'Wed, Dec 23 Outage ends',
      'Thu, Dec 24 Nothing happened',
    ]);
  });
  test('that begin and end in one row are named once', async () => {
    const short = { ...outage, end: '2026-12-22T09:45' };
    await show({ events: [], periods: [short] });
    expect(rows()).toEqual(['Tue, Dec 22 9:00 AM Outage 9:30 AM – 9:45 AM']);
    await show({
      events: [],
      periods: [{ ...outage, start: '2026-12-22', end: '2026-12-22' }],
      unit: 'day',
    });
    expect(rows()).toEqual(['Tue, Dec 22 Outage']);
  });
  test('at the same time have a lane each, and a free lane is used again', () => {
    const period = (start: string, end: string) => ({
      start: `2026-12-22T${start}`,
      end: `2026-12-22T${end}`,
    });
    const found = eventRows(
      [],
      [period('09:00', '11:00'), period('10:00', '12:00'), period('11:00', '13:00')],
      { unit: 'hour' },
    );
    const lanes = new Map(
      found.flatMap((row) => row.bands.map((band) => [band.period.start.slice(11), band.lane])),
    );
    expect([...lanes]).toEqual([
      ['09:00', 0],
      ['10:00', 1],
      ['11:00', 0],
    ]);
  });
});

describe('a row', () => {
  test('opens and closes with a press, and shows its events in the order of their times', async () => {
    await show({ events: [event('2026-12-22T09:50'), NINE] });
    expect(all('ul')).toHaveLength(0);
    one('button').click();
    await flush();
    expect(one('button').getAttribute('aria-expanded')).toBe('true');
    expect(one('button').getAttribute('aria-controls')).toBe(one('ul').id);
    expect(all('.soroe-title').map((el) => el.textContent.trim())).toEqual([
      'At 2026-12-22T09:10',
      'At 2026-12-22T09:50',
    ]);
    one('button').click();
    await flush();
    expect(all('ul')).toHaveLength(0);
  });
  test('is reached with the arrow keys, Home and End', async () => {
    await show({ events: [NINE, TEN, EVENING] });
    const at = (): number => heads().indexOf(document.activeElement as HTMLElement);
    heads()[0]?.focus();
    const seen = ['ArrowUp', 'ArrowDown', 'End', 'ArrowDown', 'ArrowUp', 'Home', 'x'].map((key) => {
      press(key);
      return at();
    });
    expect(seen).toEqual([0, 1, 2, 2, 1, 0, 0]);
    press('ArrowDown', { ctrlKey: true });
    expect(at()).toBe(0);
  });
});

test('the words are there in Japanese and Chinese', () => {
  for (const words of [en, ja, zhHans]) {
    const said = [
      words.eventCount(1),
      words.eventCount(3),
      words.eventBegins('X', undefined),
      words.eventBegins('X', '9:00'),
      words.eventEnds('X', undefined),
      words.eventEnds('X', '9:00'),
      words.eventDuring('X'),
      words.eventWithin('X', '9:00', '9:30'),
    ];
    expect(new Set(said).size).toBe(8);
  }
});
