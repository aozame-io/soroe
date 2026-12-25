/** Calculator of Soroe UI: its keys, the keyboard, and what it hands to the app. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';
import { pointer } from './keyboardStage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { REPEAT_AFTER, REPEAT_EVERY } = await import('../../../packages/ui/jsx/lib/keyPress');

/** Until Preact has drawn and run the effects. */
const SETTLED = 60;

afterEach(async () => {
  clear();
  await flush(SETTLED);
});

const display = (): HTMLInputElement => one('input') as HTMLInputElement;
const said = (): string => one('[role="status"]').textContent;
const waits = (): string => one('.soroe-waiting').textContent;
const nameOf = (el: Element): string => el.getAttribute('aria-label') ?? el.textContent;
const keyNamed = (name: string): HTMLButtonElement => {
  const found = all('button').find((el) => nameOf(el) === name);
  if (found === undefined) throw new Error(`no key ${name}`);
  return found as HTMLButtonElement;
};
async function click(...names: string[]): Promise<void> {
  names.forEach((name) => {
    keyNamed(name).click();
  });
  await flush(SETTLED);
}
/** Keys of the keyboard, typed where the focus is. */
async function type(keys: string[], on: Element = display(), more: KeyboardEventInit = {}) {
  const events = keys.map(
    (key) => new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
  );
  events.forEach((event) => {
    on.dispatchEvent(event);
  });
  await flush(SETTLED);
  return events;
}

describe('a calculator', () => {
  test('has a display, twenty keys with names, and nothing said', () => {
    draw(ui.Calculator, { defaultValue: 0 });
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Calculator');
    expect(display().value).toBe('0');
    expect(display().readOnly).toBe(true);
    expect(display().getAttribute('aria-label')).toBe('Result');
    expect(all('button').map(nameOf)).toEqual([
      'Clear',
      'Delete last digit',
      'Percent',
      'Divide',
      '7',
      '8',
      '9',
      'Multiply',
      '4',
      '5',
      '6',
      'Subtract',
      '1',
      '2',
      '3',
      'Add',
      'Change sign',
      '0',
      'Decimal point',
      'Equals',
    ]);
    expect(all('button > [aria-hidden="true"]')).toHaveLength(10);
    expect(said()).toBe('');
    expect(waits()).toBe('');
  });
  test('does the sums of its keys and tells the result at =', async () => {
    const onResult = mock();
    draw(ui.Calculator, { onResult });
    await click('1', '2', '0', '0', 'Multiply');
    expect(waits()).toBe('1,200 ×');
    expect(said()).toBe('');
    await click('1', 'Decimal point', '1', 'Equals');
    expect(display().value).toBe('1,320');
    expect(said()).toBe('1,320');
    expect(waits()).toBe('');
    expect(onResult.mock.calls).toEqual([[1320, '1320']]);
  });
  test('takes the keyboard, two keys before a draw too', async () => {
    const onResult = mock();
    draw(ui.Calculator, { onResult });
    const events = await type(['0', '.', '1', '+', '0', ',', '2', 'Enter']);
    expect(display().value).toBe('0.3');
    expect(onResult.mock.calls).toEqual([[0.3, '0.3']]);
    expect(events.every((event) => event.defaultPrevented)).toBe(true);
    await type(['Backspace', '9', '%']);
    expect(display().value).toBe('0.09');
    expect(said()).toBe('0.09');
  });
  test('leaves alone what is not its own: shortcuts, other keys, Enter on a key', async () => {
    draw(ui.Calculator, { defaultValue: 0 });
    const others = [
      ...(await type(['c', '5'], display(), { ctrlKey: true })),
      ...(await type(['v'], display(), { metaKey: true })),
      ...(await type(['1'], display(), { altKey: true })),
      ...(await type(['a', 'Tab', 'ArrowLeft'])),
      ...(await type(['Enter'], keyNamed('7'))),
    ];
    expect(others.some((event) => event.defaultPrevented)).toBe(false);
    expect(display().value).toBe('0');
    await type(['='], keyNamed('7'));
    expect(display().value).toBe('0');
  });
  test('clears at Escape, and lets it through when there is nothing to clear', async () => {
    draw(ui.Calculator, { defaultValue: 0 });
    const seen: string[] = [];
    const outside = (e: Event): void => void seen.push(e.type);
    document.addEventListener('keydown', outside);
    const [first] = await type(['Escape']);
    expect(first?.defaultPrevented).toBe(false);
    expect(seen).toHaveLength(1);
    await type(['5']);
    const [second] = await type(['Escape']);
    expect(second?.defaultPrevented).toBe(true);
    expect(seen).toHaveLength(2);
    expect(display().value).toBe('0');
    document.removeEventListener('keydown', outside);
  });
  test('shows and says why there is no number', async () => {
    const onResult = mock();
    draw(ui.Calculator, { onResult });
    await type(['8', '/', '0', '=']);
    expect(display().value).toBe('Cannot divide by zero');
    expect(display().className).toContain('is-error');
    expect(said()).toBe('Cannot divide by zero');
    expect(onResult).not.toHaveBeenCalled();
    await type([
      'c',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '9',
      '*',
      '1',
      '0',
      '+',
    ]);
    expect(display().value).toBe('Too large to show');
    expect(said()).toBe('Too large to show');
  });
  test('starts with a number and writes it in the way of a language', async () => {
    draw(ui.Calculator, { defaultValue: -1_234_567.5, locale: 'de-DE', label: 'Rechner' });
    expect(display().value).toBe('-1.234.567,5');
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Rechner');
    expect(keyNamed('Decimal point').textContent).toBe(',');
    await click('2');
    expect(display().value).toBe('2');
  });
  test('hands the number to the app, after finishing a sum that waits', async () => {
    const onUse = mock();
    draw(ui.Calculator, { defaultValue: '1200', onUse, useLabel: 'Put in' });
    await click('Put in');
    expect(onUse.mock.calls).toEqual([[1200, '1200']]);
    expect(said()).toBe('');
    await click('Multiply', '3', 'Put in');
    expect(onUse.mock.calls[1]).toEqual([3600, '3600']);
    expect(display().value).toBe('3,600');
    expect(said()).toBe('3,600');
    await click('Divide', '0', 'Put in');
    expect(onUse).toHaveBeenCalledTimes(2);
    expect(display().value).toBe('Cannot divide by zero');
    expect(keyNamed('Put in').disabled).toBe(true);
  });
  test('names the button of the app in its language, and has none without onUse', () => {
    draw(ui.Calculator, { onUse: mock() });
    expect(keyNamed('Use this number').disabled).toBe(false);
    clear();
    draw(ui.Calculator, { defaultValue: 0 });
    expect(all('button')).toHaveLength(20);
  });
  test('keeps the focus where it is at a press, or takes it into the display', async () => {
    draw(ui.Calculator, { defaultValue: 0 });
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    keyNamed('7').dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    await click('7');
    expect(document.activeElement).toBe(display());
    keyNamed('8').focus();
    await click('8');
    expect(document.activeElement).toBe(keyNamed('8'));
    expect(display().value).toBe('78');
  });
  test('goes on erasing while the erase key is held, down to 0', async () => {
    draw(ui.Calculator, { defaultValue: 0 });
    await type(['1', '2', '3']);
    const erase = keyNamed('Delete last digit');
    erase.dispatchEvent(pointer('pointerdown'));
    await flush(SETTLED);
    expect(display().value).toBe('12');
    await Bun.sleep(REPEAT_AFTER + REPEAT_EVERY * 3);
    erase.dispatchEvent(pointer('pointerup'));
    await flush(SETTLED);
    expect(display().value).toBe('0');
  });
});
