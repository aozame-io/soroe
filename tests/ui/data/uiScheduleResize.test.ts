/** Events of a schedule that a finger moves, and events that are made longer or shorter. */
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
type Times = { start: string; end: string };
type Told = [string, string, Times];
/** `without`: what the app does not give. */
type Shown = Partial<Props> & { without?: readonly ('onMove' | 'onResize')[] };

const EVENTS: readonly ScheduleEvent[] = [
  { id: 'standup', title: 'Standup', start: '2026-12-22T09:30', end: '2026-12-22T10:00' },
  { id: 'holiday', title: 'Holiday', start: '2026-12-24', end: '2026-12-25' },
  { id: 'night', title: 'Night', start: '2026-12-25T22:00', end: '2026-12-26T02:00' },
];

describe('a finger on a schedule, and the length of its events', () => {
  const told: Told[] = [];
  const opened: string[] = [];
  function Mine({ without = [], ...props }: Shown) {
    const [events, setEvents] = useState(EVENTS);
    const [day, setDay] = useState('2026-12-22');
    const take =
      (what: string) =>
      (event: ScheduleEvent, times: Times): void => {
        told.push([what, event.id, times]);
        setEvents(events.map((e) => (e.id === event.id ? { ...e, ...times } : e)));
      };
    const given: Props = {
      label: 'Mine',
      view: 'week',
      today: '2026-12-22',
      locale: 'en-US',
      onOpen: (event) => {
        opened.push(event.id);
      },
      onMove: take('move'),
      onResize: take('resize'),
      ...props,
      events,
      day,
      onDayChange: setDay,
    };
    if (without.includes('onMove')) delete given.onMove;
    if (without.includes('onResize')) delete given.onResize;
    return jsx(ui.Schedule<ScheduleEvent>, given);
  }
  const show = async (props: Shown = {}) => {
    told.length = 0;
    opened.length = 0;
    draw(Mine, props);
    await flush(60);
  };
  const chip = (id: string, day: string) => one(`[data-day="${day}"] [data-event="${id}"]`);
  const grip = (id: string, day: string) => {
    const el = chip(id, day).parentElement?.querySelector<HTMLElement>('.soroe-grip');
    if (!el) throw new Error(`no grip for ${id}`);
    return el;
  };
  const key = async (k: string, more?: KeyboardEventInit) => {
    const e = new KeyboardEvent('keydown', {
      key: k,
      bubbles: true,
      cancelable: true,
      ...(more ?? { shiftKey: true, altKey: true }),
    });
    document.activeElement?.dispatchEvent(e);
    await flush(60);
    return e.defaultPrevented;
  };
  const pointer = (type: string, clientX: number, clientY: number, pointerType = 'mouse') =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      button: 0,
      clientX,
      clientY,
      pointerType,
    });
  /** Seven days of 100 pixels side by side; all 24 hours over 600 pixels: 25 pixels are an hour. */
  const place = (): void => {
    all('section[data-day]').forEach((day, i) => {
      day.getBoundingClientRect = () => new DOMRect(i * 100, 0, 100, 700);
    });
    all('[data-minutes]').forEach((hours) => {
      hours.getBoundingClientRect = () => new DOMRect(0, 100, 100, 600);
    });
  };
  const touchMove = (): boolean => {
    const e = new Event('touchmove', { bubbles: true, cancelable: true });
    one('[data-event="standup"]').dispatchEvent(e);
    return e.defaultPrevented;
  };

  test('a finger that rests on an event lifts it, moves it, and scrolls nothing meanwhile', async () => {
    await show();
    place();
    const standup = chip('standup', '2026-12-22');
    expect(touchMove()).toBe(false);
    standup.dispatchEvent(pointer('pointerdown', 250, 200, 'touch'));
    await flush(300);
    expect([standup.classList.contains('is-dragged'), touchMove()]).toEqual([false, false]);
    await flush(150);
    expect([standup.classList.contains('is-dragged'), touchMove()]).toEqual([true, true]);
    const menu = new Event('contextmenu', { bubbles: true, cancelable: true });
    standup.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    dispatchEvent(pointer('pointermove', 350, 250, 'touch'));
    await flush(20);
    expect(standup.style.transform).toBe('translate(100px, 50px)');
    dispatchEvent(pointer('pointerup', 350, 250, 'touch'));
    standup.click();
    await flush(60);
    // A day on and two hours down
    expect(told).toEqual([
      ['move', 'standup', { start: '2026-12-23T11:30', end: '2026-12-23T12:00' }],
    ]);
    expect([opened, touchMove(), all('.is-dragged')]).toEqual([[], false, []]);
  });
  test('a finger that moves at once scrolls, one that goes up presses, and neither moves an event', async () => {
    await show();
    place();
    const standup = chip('standup', '2026-12-22');
    standup.dispatchEvent(pointer('pointerdown', 250, 200, 'touch'));
    dispatchEvent(pointer('pointermove', 250, 230, 'touch'));
    await flush(450);
    expect([standup.classList.contains('is-dragged'), touchMove()]).toEqual([false, false]);
    dispatchEvent(pointer('pointerup', 250, 300, 'touch'));
    standup.dispatchEvent(pointer('pointerdown', 250, 200, 'touch'));
    dispatchEvent(pointer('pointermove', 252, 201, 'touch'));
    dispatchEvent(pointer('pointerup', 252, 201, 'touch'));
    standup.click();
    await flush(450);
    expect([told, opened, all('.is-dragged')]).toEqual([[], ['standup'], []]);
    // Lifted and let go where it was: nothing moves, and nothing opens
    standup.dispatchEvent(pointer('pointerdown', 250, 200, 'touch'));
    await flush(450);
    dispatchEvent(pointer('pointerup', 250, 200, 'touch'));
    standup.click();
    await flush(60);
    expect([told, opened, all('.is-dragged')]).toEqual([[], ['standup'], []]);
  });
  test('a wait that is under way ends when the schedule goes', async () => {
    await show();
    chip('standup', '2026-12-22').dispatchEvent(pointer('pointerdown', 250, 200, 'touch'));
    clear();
    await flush(450);
    expect(told).toEqual([]);
  });
  test('the lower edge of an event is dragged to make it longer or shorter', async () => {
    await show();
    place();
    expect(all('.soroe-grip').map((el) => el.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
    ]);
    // The night ends on its second day: the edge is there
    expect(grip('night', '2026-12-26').closest('section')?.dataset['day']).toBe('2026-12-26');
    const edge = grip('standup', '2026-12-22');
    edge.dispatchEvent(pointer('pointerdown', 250, 350));
    dispatchEvent(pointer('pointermove', 250, 375));
    await flush(20);
    expect(chip('standup', '2026-12-22').style.height).toContain('+ 25px)');
    dispatchEvent(pointer('pointerup', 250, 375));
    await flush(60);
    expect(told).toEqual([
      ['resize', 'standup', { start: '2026-12-22T09:30', end: '2026-12-22T11:00' }],
    ]);
    expect(one('[role="status"]').textContent).toBe(
      'Standup, Tuesday, December 22, 2026, 9:30 – 11:00 AM',
    );
    expect(chip('standup', '2026-12-22').style.height).not.toContain('px');
    // Far up: a quarter of an hour is left
    grip('standup', '2026-12-22').dispatchEvent(pointer('pointerdown', 250, 350));
    dispatchEvent(pointer('pointermove', 250, 100));
    dispatchEvent(pointer('pointerup', 250, 100));
    await flush(60);
    expect(told[1]?.[2].end).toBe('2026-12-22T09:45');
    expect(opened).toEqual([]);
  });
  test('Escape and the other buttons of a mouse leave the length', async () => {
    await show();
    place();
    const edge = grip('standup', '2026-12-22');
    edge.dispatchEvent(pointer('pointerdown', 250, 350));
    dispatchEvent(pointer('pointermove', 250, 400));
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    dispatchEvent(pointer('pointerup', 250, 400));
    edge.dispatchEvent(Object.assign(pointer('pointerdown', 250, 350), { button: 2 }));
    dispatchEvent(pointer('pointermove', 250, 400));
    dispatchEvent(pointer('pointerup', 250, 400));
    await flush(60);
    expect(told).toEqual([]);
  });
  test('Alt, Shift and an arrow change the end, and the focus stays', async () => {
    await show();
    const standup = chip('standup', '2026-12-22');
    expect(standup.getAttribute('aria-keyshortcuts')).toBe(
      'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight Alt+Shift+ArrowUp Alt+Shift+ArrowDown',
    );
    standup.focus();
    expect(await key('ArrowDown')).toBe(true);
    expect(await key('ArrowRight')).toBe(false);
    expect(told).toEqual([
      ['resize', 'standup', { start: '2026-12-22T09:30', end: '2026-12-22T10:15' }],
    ]);
    expect(document.activeElement).toBe(chip('standup', '2026-12-22'));
    await key('ArrowUp');
    await key('ArrowUp');
    await key('ArrowUp');
    expect(told.map((each) => each[2].end)).toEqual([
      '2026-12-22T10:15',
      '2026-12-22T10:00',
      '2026-12-22T09:45',
    ]);
    const holiday = chip('holiday', '2026-12-24');
    expect(holiday.getAttribute('aria-keyshortcuts')).toBe(
      'Shift+ArrowLeft Shift+ArrowRight Alt+Shift+ArrowLeft Alt+Shift+ArrowRight',
    );
    holiday.focus();
    expect(await key('ArrowDown')).toBe(false);
    await key('ArrowRight');
    expect(told.at(-1)).toEqual(['resize', 'holiday', { start: '2026-12-24', end: '2026-12-26' }]);
    expect(one('[role="status"]').textContent).toBe(
      'Holiday, Thursday, December 24 – Saturday, December 26, 2026',
    );
  });
  test('in the month only whole days change their length', async () => {
    await show({ view: 'month' });
    expect(chip('standup', '2026-12-22').getAttribute('aria-keyshortcuts')).toBe(
      'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight',
    );
    chip('standup', '2026-12-22').focus();
    expect(await key('ArrowDown')).toBe(false);
    chip('holiday', '2026-12-25').focus();
    expect(await key('ArrowLeft')).toBe(true);
    expect(told).toEqual([['resize', 'holiday', { start: '2026-12-24', end: '2026-12-24' }]]);
    expect(all('.soroe-grip')).toEqual([]);
  });
  test('an app gives one of the two without the other', async () => {
    await show({ without: ['onMove'] });
    place();
    const standup = chip('standup', '2026-12-22');
    expect(standup.getAttribute('aria-keyshortcuts')).toBe('Alt+Shift+ArrowUp Alt+Shift+ArrowDown');
    expect(standup.classList.contains('is-movable')).toBe(false);
    standup.focus();
    expect(await key('ArrowDown', { shiftKey: true })).toBe(false);
    standup.dispatchEvent(pointer('pointerdown', 250, 200));
    dispatchEvent(pointer('pointermove', 450, 225));
    dispatchEvent(pointer('pointerup', 450, 225));
    standup.dispatchEvent(pointer('pointerdown', 250, 200, 'touch'));
    await flush(450);
    expect([told, touchMove(), all('.is-dragged')]).toEqual([[], false, []]);
    dispatchEvent(pointer('pointerup', 250, 200, 'touch'));
    await show({ without: ['onResize'] });
    expect(all('.soroe-grip')).toEqual([]);
    chip('standup', '2026-12-22').focus();
    expect(await key('ArrowDown')).toBe(false);
    expect(chip('holiday', '2026-12-24').getAttribute('aria-keyshortcuts')).toBe(
      'Shift+ArrowLeft Shift+ArrowRight',
    );
  });
});
