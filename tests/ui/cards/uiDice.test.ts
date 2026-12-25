/** Dice of Soroe UI: the tray with its button, and the dice on their way. ./uiDiceShapes.test.ts has the rest. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import type { DiceRoll } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

/** Until Preact has drawn and run the effects. */
const SETTLED = 60;

afterEach(async () => {
  clear();
  mock.restore();
  await flush(SETTLED);
});

const button = (): HTMLButtonElement => one('button') as HTMLButtonElement;
const said = (): string => one('[role="status"]').textContent;
const roll = (value: number): DiceRoll => ({
  dice: [{ sides: 6, value }],
  modifier: 2,
  total: value + 2,
});

/** A press or a flick on the tray, in px. */
function flick(dx: number, dy: number, last = 'pointerup'): void {
  const tray = one('[data-throws]');
  const at = (type: string, x: number, y: number): Event =>
    Object.assign(new Event(type, { bubbles: true }), {
      pointerId: 1,
      button: 0,
      clientX: x,
      clientY: y,
    });
  tray.setPointerCapture = () => undefined;
  tray.dispatchEvent(at('pointerdown', 50, 50));
  tray.dispatchEvent(at('pointermove', 50 + dx, 50 + dy));
  tray.dispatchEvent(at(last, 50 + dx, 50 + dy));
}

describe('Dice, for those who asked for less motion', () => {
  test('says what will be rolled, then the sum and the total', async () => {
    const onRoll = mock<(roll: DiceRoll) => void>();
    draw(ui.Dice, { dice: '2d6+3', onRoll });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Dice');
    expect(said()).toBe('2d6 + 3');
    expect(all('svg > g')).toHaveLength(2);
    button().click();
    await flush(SETTLED);
    expect(onRoll).toHaveBeenCalledTimes(1);
    const [got] = onRoll.mock.calls[0] ?? [];
    const [a, b] = got?.dice.map(({ value }) => value) ?? [];
    expect(said()).toBe(`${String(a)} + ${String(b)} + 3 = ${String(got?.total)}`);
  });

  test('a die alone has only its total', async () => {
    draw(ui.Dice, { dice: '1d6' });
    button().click();
    await flush(SETTLED);
    expect(said()).toMatch(/^[1-6]$/u);
  });

  test('a press and a flick on the tray roll, a scroll does not', async () => {
    const onRoll = mock();
    draw(ui.Dice, { onRoll });
    await flush(SETTLED);
    flick(0, 0);
    await flush(SETTLED);
    flick(80, 10);
    await flush(SETTLED);
    expect(onRoll).toHaveBeenCalledTimes(2);
    flick(0, 80, 'pointercancel');
    await flush(SETTLED);
    expect(onRoll).toHaveBeenCalledTimes(2);
  });

  test('other dice start anew, and the ones before do not come back rolled', async () => {
    const onRoll = mock();
    draw(ui.Dice, { dice: '1d6', onRoll });
    button().click();
    await flush(SETTLED);
    draw(ui.Dice, { dice: '1d8', onRoll });
    await flush(SETTLED);
    expect(said()).toBe('1d8');
    draw(ui.Dice, { dice: '1d6', onRoll });
    await flush(SETTLED);
    expect(said()).toBe('1d6');
    expect(onRoll).toHaveBeenCalledTimes(1);
  });

  test('says what it cannot read, in each language', () => {
    draw(ui.Dice, { dice: '2d7' });
    expect(one('p').textContent).toBe('“2d7” cannot be rolled. Write dice as 2d6 + 3.');
    expect(all('button, svg')).toHaveLength(0);
    expect(ja.notDice('2d7')).toContain('「2d7」');
    expect(zhHans.notDice('2d7')).toContain('“2d7”');
  });

  test('a roll made elsewhere lies there, and a new object is a new roll', async () => {
    const onRoll = mock();
    draw(ui.Dice, { roll: roll(4), onRoll, dice: '1d6 + 2' });
    await flush(SETTLED);
    expect(all('button, [data-throws]')).toHaveLength(0);
    expect(said()).toBe('4 + 2 = 6');
    expect(onRoll).not.toHaveBeenCalled();
    const again = roll(4);
    draw(ui.Dice, { roll: again, onRoll, dice: '1d6 + 2' });
    await flush(SETTLED);
    draw(ui.Dice, { roll: again, onRoll, dice: '1d6 + 2' });
    await flush(SETTLED);
    expect(onRoll.mock.calls).toEqual([[again]]);
    draw(ui.Dice, { roll: null, onRoll, dice: '1d6 + 2' });
    await flush(SETTLED);
    expect(said()).toBe('1d6 + 2');
  });
});

describe('Dice in motion', () => {
  let frames: FrameRequestCallback[] = [];
  /** Goes to a moment, in ms. */
  const go = async (now: number): Promise<void> => {
    frames.splice(0).forEach((frame) => {
      frame(now);
    });
    await flush(SETTLED);
  };
  const faces = (): string[] => all('svg > g > g').map((el) => el.getAttribute('transform') ?? '');

  beforeEach(() => {
    frames = [];
    const real = getComputedStyle;
    spyOn(globalThis, 'getComputedStyle').mockImplementation((el) => {
      const style = real(el);
      spyOn(style, 'getPropertyValue').mockReturnValue('0.25s');
      return style;
    });
    spyOn(globalThis, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame));
    spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {
      frames = [];
    });
  });

  test('keeps the result back until they lie still, and a press on the way does nothing', async () => {
    const onRoll = mock();
    draw(ui.Dice, { roll: roll(1), onRoll });
    await flush(SETTLED);
    const before = faces();
    draw(ui.Dice, { roll: roll(5), onRoll });
    await flush(SETTLED);
    expect(faces()).not.toEqual(before);
    expect(said()).toBe('');
    await go(1000);
    await go(1500);
    expect(said()).toBe('');
    expect(onRoll).not.toHaveBeenCalled();
    await go(4000);
    expect(said()).toBe('5 + 2 = 7');
    expect(onRoll).toHaveBeenCalledTimes(1);
    expect(frames).toHaveLength(0);
  });

  test('rolls once for two presses', async () => {
    const onRoll = mock();
    draw(ui.Dice, { onRoll });
    button().click();
    await flush(SETTLED);
    button().click();
    flick(50, 0);
    await flush(SETTLED);
    await go(1000);
    await go(4000);
    expect(onRoll).toHaveBeenCalledTimes(1);
  });

  test('what lies there in the end is what is drawn without the way', async () => {
    draw(ui.Dice, { roll: roll(2) });
    await flush(SETTLED);
    draw(ui.Dice, { roll: roll(3) });
    await flush(SETTLED);
    await go(1000);
    await go(1400);
    await go(9000);
    const up = all('svg > g > g').filter((el) => el.style.display !== 'none');
    // The one that looks most to the reader is drawn largest: 3 dots
    const sizes = up.map((el) => {
      const [a = 0, b = 0, c = 0, d = 0] = (
        /\((.*)\)/u.exec(el.getAttribute('transform') ?? '')?.[1] ?? ''
      )
        .split(' ')
        .map(Number);
      return { size: a * d - b * c, dots: el.querySelectorAll('circle').length };
    });
    expect(sizes.toSorted((x, y) => y.size - x.size)[0]?.dots).toBe(3);
  });

  test('taken away on the way, it stops', async () => {
    const onRoll = mock();
    draw(ui.Dice, { onRoll });
    button().click();
    await flush(SETTLED);
    clear();
    await flush(SETTLED);
    expect(frames).toHaveLength(0);
    expect(onRoll).not.toHaveBeenCalled();
  });
});
