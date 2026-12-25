/** Clock and Countdown of Soroe UI: what they show before and after the browser's clock is read. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

const MOMENT = Date.UTC(2026, 11, 24, 1, 23, 45);
const { clock } = await import('../../../packages/ui/jsx/lib/ticks');
const realNow = clock.now;
/** Sets the clock that the parts read. `Date.now` and the timers stay the real ones. */
const setClock = (moment: number): void => {
  clock.now = () => moment;
};

/** Until Preact has drawn and run the effects. */
const SETTLED = 60;

// The effects of the last draw run before the page goes away: Preact starts no new round of
// effects while one is still waiting, and that would be so for every test file after this one
afterEach(async () => {
  clear();
  clock.now = realNow;
  await flush(SETTLED);
});

/** What a tab does when it comes back to the front: everything that shows a time ticks at once. */
async function tickAt(moment: number): Promise<void> {
  setClock(moment);
  document.dispatchEvent(new Event('visibilitychange'));
  await flush(SETTLED);
}

describe('a clock', () => {
  test('shows a fixed moment in a time zone, and stands still', async () => {
    draw(ui.Clock, { now: MOMENT, timeZone: 'Asia/Tokyo', locale: 'en-US' });
    expect(one('time').textContent).toBe('10:23 AM');
    expect(one('time').getAttribute('datetime')).toBe('2026-12-24T01:23:45.000Z');
    await tickAt(MOMENT + 3_600_000);
    expect(one('time').textContent).toBe('10:23 AM');
  });
  test('writes the time as the language and the app ask for', () => {
    const base = { now: MOMENT, timeZone: 'America/Los_Angeles' };
    draw(ui.Clock, { ...base, locale: 'en-US', seconds: true });
    expect(one('time').textContent).toBe('5:23:45 PM');
    draw(ui.Clock, { ...base, locale: 'en-US', hour12: false, date: true });
    expect(all('time > span').map((el) => el.textContent)).toEqual(['17:23', 'Wed, Dec 23']);
    draw(ui.Clock, { ...base, locale: 'ja-JP', date: false });
    expect(one('time').textContent).toBe('17:23');
  });
  test('has no time until the clock of the browser is read, then keeps up with it', async () => {
    setClock(MOMENT);
    draw(ui.Clock, { timeZone: 'UTC', locale: 'en-US', seconds: true, date: true });
    // What a server writes too: the same shape, and no time
    expect(all('time > span').map((el) => el.textContent)).toEqual(['--:--:--', '\u00A0']);
    expect(one('time').hasAttribute('datetime')).toBe(false);
    await flush(SETTLED);
    expect(one('time > span').textContent).toBe('1:23:45 AM');
    await tickAt(MOMENT + 2000);
    expect(one('time > span').textContent).toBe('1:23:47 AM');
    document.dispatchEvent(new Event('visibilitychange'));
    await flush(SETTLED);
    expect(one('time > span').textContent).toBe('1:23:47 AM');
  });
  test('without seconds its placeholder is as short as its time', () => {
    setClock(MOMENT);
    draw(ui.Clock, { timeZone: 'UTC' });
    expect(one('time').textContent).toBe('--:--');
  });
  test('as a face it has hands, and the time as text for screen readers', () => {
    draw(ui.Clock, { variant: 'analog' as const, now: MOMENT, timeZone: 'UTC', locale: 'en-US' });
    expect(one('svg').getAttribute('aria-hidden')).toBe('true');
    // 12 marks, and the hour and the minute hand
    expect(all('line')).toHaveLength(14);
    expect(one('.is-minute').getAttribute('x2')).toBe('74.09');
    expect(one('time').textContent).toBe('1:23 AM');
    draw(ui.Clock, { variant: 'analog' as const, now: MOMENT, timeZone: 'UTC', seconds: true });
    expect(all('line')).toHaveLength(15);
    expect([one('.is-second').getAttribute('x2'), one('.is-second').getAttribute('y2')]).toEqual([
      '10.00',
      '50.00',
    ]);
  });
  test('a face has no hands before the time is known', () => {
    setClock(MOMENT);
    draw(ui.Clock, { variant: 'analog' as const });
    expect(all('line')).toHaveLength(12);
  });
  test('a moment that is no date shows no time', () => {
    draw(ui.Clock, { now: 'not a date' });
    expect(one('time').textContent).toBe('--:--');
  });
});

describe('a countdown', () => {
  const TO = MOMENT + 90_061_000;
  const numbers = (): string[] => all('.soroe-number').map((el) => el.textContent);
  test('shows what is left from a fixed moment, and says it in words', () => {
    draw(ui.Countdown, { to: TO, now: MOMENT, label: 'Until the sale', locale: 'en-US' });
    expect(numbers()).toEqual(['1', '01', '01', '01']);
    expect(all('.soroe-unit').map((el) => el.textContent)).toEqual([
      'day',
      'hour',
      'minute',
      'second',
    ]);
    const timer = one('[role="timer"]');
    expect(timer.getAttribute('aria-label')).toBe('Until the sale');
    expect(timer.lastElementChild?.textContent).toBe('1 day, 1 hour, 1 minute, 1 second');
    expect(all('.soroe-part').every((el) => el.getAttribute('aria-hidden') === 'true')).toBe(true);
  });
  test('names the units in the language, and can leave the seconds out', () => {
    draw(ui.Countdown, { to: TO, now: MOMENT, label: 'セールまで', locale: 'ja', noSeconds: true });
    expect(all('.soroe-unit').map((el) => el.textContent)).toEqual(['日', '時間', '分']);
  });
  test('counts on with the clock, and tells once when the moment comes', async () => {
    const onDone = mock();
    setClock(MOMENT);
    draw(ui.Countdown, { to: MOMENT + 2000, label: 'Soon', locale: 'en', onDone });
    expect(numbers()).toEqual(['--', '--', '--', '--']);
    await flush(SETTLED);
    expect(numbers()).toEqual(['0', '00', '00', '02']);
    await tickAt(MOMENT + 1001);
    expect(numbers()).toEqual(['0', '00', '00', '01']);
    expect(onDone).toHaveBeenCalledTimes(0);
    await tickAt(MOMENT + 2000);
    expect(numbers()).toEqual(['0', '00', '00', '00']);
    await tickAt(MOMENT + 9000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  test('a moment that was past when the page opened is not told', async () => {
    const onDone = mock();
    setClock(MOMENT);
    draw(ui.Countdown, { to: MOMENT - 5, label: 'Gone', onDone });
    await flush(SETTLED);
    expect(numbers()).toEqual(['0', '00', '00', '00']);
    expect(onDone).toHaveBeenCalledTimes(0);
  });
  test('rests when a moment cannot be read, and shows no NaN', async () => {
    let read = 0;
    clock.now = () => {
      read += 1;
      return MOMENT;
    };
    draw(ui.Countdown, { to: 'not a date', label: 'Never' });
    await flush(200);
    expect(read).toBe(0);
    draw(ui.Countdown, { to: TO, now: 'not a date', label: 'Unknown', locale: 'en' });
    expect(one('[role="timer"]').textContent).not.toContain('NaN');
    expect(one('.soroe-number').textContent).toBe('--');
  });
  test('a moment that is no date draws nothing', () => {
    draw(ui.Countdown, { to: 'not a date', label: 'Never' });
    expect(all('[role="timer"]')).toHaveLength(0);
  });
});
