/** Events of a schedule that are moved: with Shift and an arrow key, or dragged with a mouse. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { ScheduleEvent, ScheduleProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

type Props = ScheduleProps<ScheduleEvent>;
/** `without`: what the app does not give. */
type Shown = Partial<Props> & { without?: readonly ('onMove' | 'onOpen')[] };
type Times = { start: string; end: string };

const EVENTS: readonly ScheduleEvent[] = [
  { id: 'standup', title: 'Standup', start: '2026-12-22T09:30', end: '2026-12-22T10:00' },
  { id: 'holiday', title: 'Holiday', start: '2026-12-24', end: '2026-12-25' },
  { id: 'night', title: 'Night', start: '2026-12-25T22:00', end: '2026-12-26T02:00' },
];

describe('moving the events of a schedule', () => {
  const moves: [string, Times][] = [];
  const opened: string[] = [];
  let isRefusing = false;
  function Mine({ without = [], ...props }: Shown) {
    const [events, setEvents] = useState(EVENTS);
    const [day, setDay] = useState(props.day ?? '2026-12-22');
    const given: Props = {
      label: 'Mine',
      view: 'week',
      today: '2026-12-22',
      locale: 'en-US',
      hours: [8, 18],
      onOpen: (event) => {
        opened.push(event.id);
      },
      onMove: (event, times) => {
        moves.push([event.id, times]);
        if (!isRefusing) setEvents(events.map((e) => (e.id === event.id ? { ...e, ...times } : e)));
      },
      ...props,
      events,
      day,
      onDayChange: setDay,
    };
    if (without.includes('onMove')) delete given.onMove;
    if (without.includes('onOpen')) delete given.onOpen;
    return jsx(ui.Schedule<ScheduleEvent>, given);
  }
  const show = async (props: Shown = {}) => {
    moves.length = 0;
    opened.length = 0;
    isRefusing = false;
    draw(Mine, props);
    await flush(60);
  };
  const chips = (id: string) => all(`[data-event="${id}"]`);
  const chip = (id: string, day: string) => one(`[data-day="${day}"] [data-event="${id}"]`);
  const key = async (k: string, more?: KeyboardEventInit) => {
    const e = new KeyboardEvent('keydown', {
      key: k,
      bubbles: true,
      cancelable: true,
      ...(more ?? { shiftKey: true }),
    });
    document.activeElement?.dispatchEvent(e);
    await flush(60);
    return e.defaultPrevented;
  };
  const pointer = (type: string, clientX: number, clientY: number, more: object = {}) =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      button: 0,
      clientX,
      clientY,
      pointerType: 'mouse',
      ...more,
    });
  /**
   * Seven days of 100 pixels side by side. The night event makes the hours all 24, over 600 pixels:
   * 25 pixels are an hour.
   */
  const place = (): void => {
    all('section[data-day]').forEach((day, i) => {
      day.getBoundingClientRect = () => new DOMRect(i * 100, 0, 100, 700);
    });
    all('[data-minutes]').forEach((hours) => {
      hours.getBoundingClientRect = () => new DOMRect(0, 100, 100, 600);
    });
  };

  test('without `onMove` the events are as before, and nothing tells of keys', async () => {
    await show({ without: ['onMove'] });
    expect(chips('standup')[0]?.hasAttribute('aria-keyshortcuts')).toBe(false);
    expect(all('[role="status"]')).toEqual([]);
    chip('standup', '2026-12-22').focus();
    expect(await key('ArrowDown')).toBe(false);
    await show({ without: ['onMove', 'onOpen'] });
    expect(chips('standup')).toEqual([]);
  });
  test('Shift and an arrow move an event, say where it is, and keep the focus on it', async () => {
    await show();
    const standup = chip('standup', '2026-12-22');
    expect(standup.getAttribute('aria-keyshortcuts')).toBe(
      'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight',
    );
    standup.focus();
    expect(await key('ArrowDown')).toBe(true);
    expect(moves).toEqual([['standup', { start: '2026-12-22T09:45', end: '2026-12-22T10:15' }]]);
    expect(one('[role="status"]').textContent).toBe(
      'Standup, Tuesday, December 22, 2026, 9:45 – 10:15 AM',
    );
    expect(await key('ArrowRight')).toBe(true);
    expect(moves[1]).toEqual(['standup', { start: '2026-12-23T09:45', end: '2026-12-23T10:15' }]);
    expect(document.activeElement).toBe(chip('standup', '2026-12-23'));
    await key('ArrowUp');
    await key('ArrowLeft');
    expect(moves.at(-1)).toEqual([
      'standup',
      { start: '2026-12-22T09:30', end: '2026-12-22T10:00' },
    ]);
    expect(document.activeElement).toBe(chip('standup', '2026-12-22'));
  });
  test('keys that come faster than the schedule is drawn add up', async () => {
    await show();
    const standup = chip('standup', '2026-12-22');
    standup.focus();
    ['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown'].forEach((k) => {
      standup.dispatchEvent(
        new KeyboardEvent('keydown', { key: k, shiftKey: true, bubbles: true, cancelable: true }),
      );
    });
    await flush(60);
    expect(moves.at(-1)).toEqual([
      'standup',
      { start: '2026-12-24T10:00', end: '2026-12-24T10:30' },
    ]);
    expect(document.activeElement).toBe(chip('standup', '2026-12-24'));
    // What the app refused is not added to
    isRefusing = true;
    await key('ArrowDown');
    await flush(450);
    await key('ArrowDown');
    expect(moves.at(-1)).toEqual([
      'standup',
      { start: '2026-12-24T10:15', end: '2026-12-24T10:45' },
    ]);
  });
  test('an arrow alone, or with another key held, moves nothing', async () => {
    await show();
    chip('standup', '2026-12-22').focus();
    expect(await key('ArrowDown', {})).toBe(false);
    expect(await key('ArrowDown', { shiftKey: true, ctrlKey: true })).toBe(false);
    expect(await key('ArrowDown', { shiftKey: true, altKey: true })).toBe(false);
    expect(await key('ArrowDown', { shiftKey: true, metaKey: true })).toBe(false);
    expect(await key('Enter')).toBe(false);
    expect(moves).toEqual([]);
  });
  test('whole days move to the side only, and a day of a long event keeps the focus', async () => {
    await show();
    const second = chip('holiday', '2026-12-25');
    expect(second.getAttribute('aria-keyshortcuts')).toBe('Shift+ArrowLeft Shift+ArrowRight');
    second.focus();
    expect(await key('ArrowDown')).toBe(false);
    expect(await key('ArrowLeft')).toBe(true);
    expect(moves).toEqual([['holiday', { start: '2026-12-23', end: '2026-12-24' }]]);
    expect(one('[role="status"]').textContent).toBe(
      'Holiday, Wednesday, December 23 – Thursday, December 24, 2026',
    );
    expect(document.activeElement).toBe(chip('holiday', '2026-12-24'));
  });
  test('an event that leaves the week takes the week along', async () => {
    await show();
    chip('night', '2026-12-26').focus();
    await key('ArrowRight');
    expect(moves).toEqual([['night', { start: '2026-12-26T22:00', end: '2026-12-27T02:00' }]]);
    expect(one('[aria-live="polite"]').textContent).toBe('Dec 27, 2026 – Jan 2, 2027');
    expect(document.activeElement).toBe(chip('night', '2026-12-27'));
  });
  test('in the month, up and down are a week, also for whole days', async () => {
    await show({ view: 'month' });
    const holiday = chip('holiday', '2026-12-24');
    expect(holiday.getAttribute('aria-keyshortcuts')).toContain('Shift+ArrowUp');
    holiday.focus();
    await key('ArrowUp');
    expect(moves).toEqual([['holiday', { start: '2026-12-17', end: '2026-12-18' }]]);
    expect(document.activeElement).toBe(chip('holiday', '2026-12-17'));
    chip('standup', '2026-12-22').focus();
    await key('ArrowDown');
    expect(moves[1]).toEqual(['standup', { start: '2026-12-29T09:30', end: '2026-12-29T10:00' }]);
  });
  test('an app that refuses a move keeps the event, and a move that changes nothing is not told', async () => {
    await show({ events: EVENTS });
    isRefusing = true;
    const standup = chip('standup', '2026-12-22');
    standup.focus();
    await key('ArrowRight');
    expect(moves).toHaveLength(1);
    expect([document.activeElement, all('[data-day="2026-12-23"] [data-event]')]).toEqual([
      standup,
      [],
    ]);
  });
  test('a mouse drags an event to another day and hour, and the press opens nothing', async () => {
    await show();
    place();
    const standup = chip('standup', '2026-12-22');
    standup.dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointermove', 252, 201));
    await flush(20);
    expect(standup.classList.contains('is-dragged')).toBe(false);
    dispatchEvent(pointer('pointermove', 450, 225));
    await flush(20);
    expect([standup.classList.contains('is-dragged'), standup.style.transform]).toEqual([
      true,
      'translate(200px, 25px)',
    ]);
    dispatchEvent(pointer('pointerup', 450, 225));
    standup.click();
    await flush(60);
    // Two days on, and an hour down
    expect(moves).toEqual([['standup', { start: '2026-12-24T10:30', end: '2026-12-24T11:00' }]]);
    expect(opened).toEqual([]);
    expect(all('.is-dragged')).toEqual([]);
    chip('standup', '2026-12-24').click();
    expect(opened).toEqual(['standup']);
  });
  test('whole days are dragged to the side, and in the month to any day', async () => {
    await show();
    place();
    chip('holiday', '2026-12-24').dispatchEvent(pointer('pointerdown', 450, 50));
    dispatchEvent(pointer('pointermove', 150, 300));
    dispatchEvent(pointer('pointerup', 150, 300));
    await flush(60);
    expect(moves).toEqual([['holiday', { start: '2026-12-21', end: '2026-12-22' }]]);
    await show({ view: 'month' });
    all('td[data-day]').forEach((cell, i) => {
      cell.getBoundingClientRect = () =>
        new DOMRect((i % 7) * 100, Math.floor(i / 7) * 80, 100, 80);
    });
    // The month begins with Sunday, November 29: December 22 is the third day of the fourth week
    chip('standup', '2026-12-22').dispatchEvent(pointer('pointerdown', 250, 280));
    dispatchEvent(pointer('pointermove', 450, 20));
    dispatchEvent(pointer('pointerup', 450, 20));
    await flush(60);
    expect(moves).toEqual([['standup', { start: '2026-12-03T09:30', end: '2026-12-03T10:00' }]]);
  });
  test('Escape, a drop outside the days, and a drop where it was move nothing', async () => {
    await show();
    place();
    const standup = chip('standup', '2026-12-22');
    standup.dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointermove', 450, 260));
    await flush(20);
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await flush(20);
    expect(all('.is-dragged')).toEqual([]);
    dispatchEvent(pointer('pointerup', 450, 260));
    standup.dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointermove', 950, 260));
    dispatchEvent(pointer('pointerup', 950, 260));
    standup.dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointermove', 260, 202));
    dispatchEvent(pointer('pointerup', 260, 202));
    await flush(60);
    expect(moves).toEqual([]);
  });
  test('a finger and the other buttons of a mouse drag nothing, and a press alone opens', async () => {
    await show();
    place();
    const standup = chip('standup', '2026-12-22');
    standup.dispatchEvent(pointer('pointerdown', 250, 200, { pointerType: 'touch' }));
    dispatchEvent(pointer('pointermove', 450, 260));
    dispatchEvent(pointer('pointerup', 450, 260));
    standup.dispatchEvent(pointer('pointerdown', 250, 200, { button: 2 }));
    dispatchEvent(pointer('pointermove', 450, 260));
    dispatchEvent(pointer('pointerup', 450, 260));
    standup.dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointerup', 250, 200));
    standup.click();
    await flush(60);
    expect([moves, opened]).toEqual([[], ['standup']]);
  });
  test('a drag that is under way ends when the schedule goes', async () => {
    await show();
    place();
    chip('standup', '2026-12-22').dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointermove', 450, 260));
    clear();
    await flush(20);
    dispatchEvent(pointer('pointerup', 450, 260));
    expect(moves).toEqual([]);
  });
});
