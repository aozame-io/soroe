/** Stopwatch and Timer of Soroe UI: the buttons, what is shown, and what screen readers are told. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

const T0 = Date.UTC(2026, 11, 24, 1, 0, 0);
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

const buttons = (): string[] => all('button').map((el) => el.textContent);
const button = (text: string): HTMLButtonElement => {
  const found = all('button').find((el) => el.textContent === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found as HTMLButtonElement;
};
const shown = (): string => one('[role="timer"] > [aria-hidden="true"]').textContent;
const said = (): string => one('[role="status"]').textContent;

/** Presses a button at a moment of the clock. */
async function press(text: string, at: number): Promise<void> {
  setClock(at);
  button(text).click();
  await flush(SETTLED);
}
/** What a tab does when it comes back to the front: everything that shows a time ticks at once. */
async function tickAt(moment: number): Promise<void> {
  setClock(moment);
  document.dispatchEvent(new Event('visibilitychange'));
  await flush(SETTLED);
}

describe('a stopwatch', () => {
  test('starts at zero, with nothing to lap or to reset', () => {
    draw(ui.Stopwatch, { noLaps: false });
    expect(shown()).toBe('0:00.00');
    expect(buttons()).toEqual(['Start', 'Lap', 'Reset']);
    expect([button('Lap').disabled, button('Reset').disabled]).toEqual([true, true]);
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Stopwatch');
    expect(said()).toBe('');
  });
  test('shows the time since the start, without the pauses', async () => {
    draw(ui.Stopwatch, { label: 'Lap times' });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Lap times');
    await press('Start', T0);
    expect(buttons()).toEqual(['Pause', 'Lap', 'Reset']);
    await tickAt(T0 + 65_320);
    expect(shown()).toBe('1:05.32');
    expect(one('[role="timer"]').lastElementChild?.textContent).toBe('1 minute, 5 seconds');
    await press('Pause', T0 + 70_000);
    expect(shown()).toBe('1:10.00');
    expect(buttons()).toEqual(['Resume', 'Lap', 'Reset']);
    // An hour in the back changes nothing while it stands
    await tickAt(T0 + 3_600_000);
    expect(shown()).toBe('1:10.00');
    await press('Resume', T0 + 3_600_000);
    await tickAt(T0 + 3_601_500);
    expect(shown()).toBe('1:11.50');
  });
  test('lists its laps, the newest first, and says each one', async () => {
    const onLap = mock();
    draw(ui.Stopwatch, { precision: 'tenth' as const, onLap });
    await press('Start', T0);
    await press('Lap', T0 + 1500);
    expect(onLap).toHaveBeenLastCalledWith(1500, 1500);
    expect(said()).toBe('Lap 1, 0:01.5');
    await press('Lap', T0 + 2000);
    expect(onLap).toHaveBeenLastCalledWith(500, 2000);
    expect(all('li').map((el) => el.textContent)).toEqual([
      'Lap 20:00.5Total 0:02.0',
      'Lap 10:01.5Total 0:01.5',
    ]);
    expect(one('ol').hasAttribute('reversed')).toBe(true);
    await press('Pause', T0 + 3000);
    await press('Reset', T0 + 4000);
    expect([shown(), said(), all('li').length]).toEqual(['0:00.0', '', 0]);
    expect(buttons()).toEqual(['Start', 'Lap', 'Reset']);
  });
  test('can be without laps, and in whole seconds', async () => {
    draw(ui.Stopwatch, { noLaps: true, precision: 'second' as const });
    expect(buttons()).toEqual(['Start', 'Reset']);
    await press('Start', T0);
    await tickAt(T0 + 1999);
    expect(shown()).toBe('0:01');
  });
});

describe('a timer', () => {
  test('shows its whole time, and the buttons for it', () => {
    draw(ui.Timer, { duration: 300 });
    expect(shown()).toBe('5:00');
    expect(buttons()).toEqual(['Start', '+1:00Add 1 minute', 'Reset']);
    expect(button('Reset').disabled).toBe(true);
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Timer');
    expect(one('svg').getAttribute('aria-hidden')).toBe('true');
  });
  test('counts down by the clock, and says how much is left only at a mark', async () => {
    draw(ui.Timer, { duration: 90, label: 'Tea' });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Tea');
    await press('Start', T0);
    await tickAt(T0 + 1001);
    expect([shown(), said()]).toEqual(['1:29', '']);
    await tickAt(T0 + 30_000);
    expect([shown(), said()]).toEqual(['1:00', '1 minute left']);
    await tickAt(T0 + 45_000);
    expect([shown(), said()]).toEqual(['0:45', '1 minute left']);
    await tickAt(T0 + 60_000);
    expect(said()).toBe('30 seconds left');
    await press('Pause', T0 + 61_000);
    expect([shown(), said()]).toEqual(['0:29', '']);
    expect(buttons()[0]).toBe('Resume');
    await press('Reset', T0 + 62_000);
    expect([shown(), buttons()[0]]).toEqual(['1:30', 'Start']);
  });
  test('gets more time from its button, which can be left out or changed', async () => {
    draw(ui.Timer, { duration: 60, extendBy: 600 });
    await press('+10:00Add 10 minutes', T0);
    expect(shown()).toBe('11:00');
    expect([buttons()[0], button('Reset').disabled]).toEqual(['Start', false]);
    await press('Reset', T0);
    expect([shown(), button('Reset').disabled]).toEqual(['1:00', true]);
    clear();
    draw(ui.Timer, { duration: 60, extendBy: 0 });
    expect(buttons()).toEqual(['Start', 'Reset']);
  });
  test('an hour or more shows the hours', () => {
    draw(ui.Timer, { duration: 5400 });
    expect(shown()).toBe('1:30:00');
  });
  test('with no time it cannot be started', () => {
    draw(ui.Timer, { duration: 0 });
    expect([shown(), button('Start').disabled]).toEqual(['0:00', true]);
  });
  test('is set back when it is given another time', async () => {
    draw(ui.Timer, { duration: 60 });
    await press('Start', T0);
    draw(ui.Timer, { duration: 120 });
    await flush(SETTLED);
    expect([shown(), buttons()[0]]).toEqual(['2:00', 'Start']);
  });
});

describe('a timer of many days', () => {
  // A browser runs a timeout of more than 2 ** 31 - 1 ms at once
  test('waits for its end, and does not look for it again and again', async () => {
    const onDone = mock();
    draw(ui.Timer, { duration: 30 * 86_400, onDone });
    let read = 0;
    clock.now = () => {
      read += 1;
      return T0;
    };
    button('Start').click();
    await flush(300);
    expect(read).toBeLessThan(10);
    expect(onDone).not.toHaveBeenCalled();
    expect(buttons()[0]).toBe('Pause');
  });
});

describe('a timer whose time is up', () => {
  // The real clock: the end is a timeout of its own
  test('tells the app once and screen readers, and starts again from the whole time', async () => {
    const onDone = mock();
    draw(ui.Timer, { duration: 0.05, onDone });
    button('Start').click();
    await flush(200);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect([shown(), said(), buttons()[0]]).toEqual(['0:00', 'Time is up', 'Start']);
    expect(all('.is-done')).toHaveLength(1);
    button('+1:00Add 1 minute').click();
    await flush(SETTLED);
    expect([shown(), said(), buttons()[0]]).toEqual(['1:00', '1 minute left', 'Pause']);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  test('started again, it runs its whole time once more', async () => {
    const onDone = mock();
    draw(ui.Timer, { duration: 0.05, onDone });
    button('Start').click();
    await flush(200);
    button('Start').click();
    await flush(200);
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});
