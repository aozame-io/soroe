/** The on-screen keyboard: typing into a field, and what each kind of key does. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../dom';
import { all, clear, draw, named } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { byPointer, input, keyOf, pointer, press, settle, tap, tidy } =
  await import('./keyboardStage');
const { REPEAT_AFTER, REPEAT_EVERY } = await import('../../../packages/ui/jsx/lib/keyPress');
const { selectionOf, isTextField, typeText } =
  await import('../../../packages/ui/jsx/lib/keyboardField');
const { lastCharacter } = await import('../../../packages/ui/jsx/lib/keyboardText');

/**
 * Browsers empty a number field that is given what is no finished number (HTML, "value
 * sanitization"). happy-dom keeps it. Returns what puts the setter of happy-dom back.
 */
function asBrowsers(): () => void {
  const proto = HTMLInputElement.prototype;
  const own = Object.getOwnPropertyDescriptor(proto, 'value');
  if (own === undefined) throw new Error('no value');
  Object.defineProperty(proto, 'value', {
    ...own,
    set(this: HTMLInputElement, value: string) {
      const isNumber = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/u.test(value);
      own.set?.call(this, this.type === 'number' && !isNumber ? '' : value);
    },
  });
  return () => {
    Object.defineProperty(proto, 'value', own);
  };
}

afterEach(tidy);

describe('typing into a field', () => {
  test('goes in at the caret and over what is selected, and the app hears it as typing', async () => {
    const el = input();
    el.value = 'abcd';
    el.focus();
    el.setSelectionRange(1, 3);
    const heard: string[] = [];
    ['beforeinput', 'input', 'change'].forEach((kind) => {
      el.addEventListener(kind, (e) => {
        const typed = e instanceof InputEvent ? `${e.inputType}:${e.data ?? ''}` : ':';
        heard.push(`${kind}:${typed}`);
      });
    });
    draw(ui.Keyboard, { layout: ui.latinKeys, for: 'field' });
    await settle();
    await press('x');
    expect([el.value, ...selectionOf(el)]).toEqual(['axd', 2, 2]);
    expect(heard).toEqual(['beforeinput:insertText:x', 'input:insertText:x']);
    await press('Delete');
    expect([el.value, ...selectionOf(el)]).toEqual(['ad', 1, 1]);
    // Leaving the field says that it changed, once
    el.dispatchEvent(new Event('blur'));
    el.dispatchEvent(new Event('blur'));
    expect(heard.filter((line) => line.startsWith('change'))).toHaveLength(1);
  });
  test('the press keeps the focus where it is, and the device keyboard away from the field', async () => {
    const el = input({ inputmode: 'numeric' });
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field' });
    await settle();
    expect(el.getAttribute('inputmode')).toBe('none');
    expect(tap('1')).toBe(true);
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    expect(keyOf('1').dispatchEvent(down)).toBe(false);
    clear();
    await settle();
    expect(el.getAttribute('inputmode')).toBe('numeric');
    // With the device keyboard let in, and for a field that had no mode
    el.removeAttribute('inputmode');
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field', deviceKeyboard: true });
    await settle();
    expect(el.hasAttribute('inputmode')).toBe(false);
    clear();
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field' });
    await settle();
    expect(el.getAttribute('inputmode')).toBe('none');
    clear();
    await settle();
    expect(el.hasAttribute('inputmode')).toBe(false);
  });
  test('a field that is full, or an app that refuses, takes nothing', async () => {
    const el = input({ maxlength: '2' });
    draw(ui.Keyboard, { layout: ui.decimalKeys, for: 'field' });
    await settle();
    await press('1', '.', '5');
    expect(el.value).toBe('1.');
    el.addEventListener('beforeinput', (e) => e.preventDefault());
    await press('Delete');
    expect(el.value).toBe('1.');
  });
  test('a number field keeps its number where the browser would empty it for an unfinished one', async () => {
    const putBack = asBrowsers();
    const el = input({ type: 'number' });
    const heard = mock((_e: Event): void => undefined);
    draw(ui.Keyboard, { layout: ui.decimalKeys, for: 'field' });
    await settle();
    await press('1');
    el.addEventListener('beforeinput', heard);
    el.addEventListener('input', heard);
    await press('.');
    expect([el.value, heard.mock.calls.length]).toEqual(['1', 0]);
    await press('2');
    expect(el.value).toBe('12');
    // What is left without the digit is no number either: the point, or the minus, goes with it
    el.value = '1.5';
    await press('Delete');
    expect(el.value).toBe('1');
    el.value = '-5';
    await press('Delete');
    expect(el.value).toBe('');
    putBack();
  });
  test('without `for` it types into the field with the focus, or the one that had it last', async () => {
    const first = input();
    const second = document.createElement('textarea');
    document.body.append(second);
    first.focus();
    draw(ui.Keyboard, { layout: ui.latinKeys });
    await settle();
    await press('a');
    second.focus();
    await press('b', 'Enter', 'c');
    expect([first.value, second.value]).toEqual(['a', 'b\nc']);
    // A key that took the focus itself still knows the field
    keyOf('d').focus();
    await press('d');
    expect(second.value).toBe('b\ncd');
    second.remove();
    await press('e');
    first.readOnly = true;
    first.focus();
    await press('f');
    expect(first.value).toBe('a');
  });
  test('a field without a caret gets it at its end, and one that cannot be typed into is none', () => {
    const el = input({ type: 'text' });
    el.value = 'ab';
    Object.defineProperty(el, 'selectionStart', { get: () => null, configurable: true });
    Object.defineProperty(el, 'selectionEnd', { get: () => null });
    el.setSelectionRange = () => {
      throw new Error('no caret');
    };
    expect(selectionOf(el)).toEqual([2, 2]);
    expect(typeText(el, 'c')).toBe(true);
    expect(el.value).toBe('abc');
    Object.defineProperty(el, 'selectionStart', {
      get: () => {
        throw new Error('no caret');
      },
    });
    expect(selectionOf(el)).toEqual([3, 3]);
    const check = document.createElement('input');
    check.type = 'checkbox';
    const off = document.createElement('textarea');
    off.disabled = true;
    expect([check, off, null, document.createElement('textarea')].map(isTextField)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });
  test('where the browser cannot split a text into characters, a pair of code units is still one', () => {
    const { Segmenter } = Intl;
    Object.defineProperty(Intl, 'Segmenter', { value: undefined, configurable: true });
    expect([lastCharacter('a😀'), lastCharacter('')]).toEqual(['😀', '']);
    Object.defineProperty(Intl, 'Segmenter', { value: Segmenter, configurable: true });
    expect(lastCharacter('a👍🏽')).toBe('👍🏽');
  });
});

describe('the keys', () => {
  test('the enter key sends the form of a one-line field, or does what the app says', async () => {
    const form = document.createElement('form');
    const el = input();
    form.append(el);
    document.body.append(form);
    const sent = mock((e: Event) => e.preventDefault());
    form.addEventListener('submit', sent);
    draw(ui.Keyboard, { layout: ui.latinKeys, for: 'field' });
    await settle();
    await press('Enter');
    expect(sent).toHaveBeenCalledTimes(1);
    const onEnter = mock();
    draw(ui.Keyboard, { layout: ui.latinKeys, for: 'field', onEnter });
    await settle();
    await press('Enter');
    expect([sent.mock.calls.length, onEnter.mock.calls.length]).toEqual([1, 1]);
    form.remove();
  });
  test('the shift key gives one capital, and the plane of the signs stays until it is left', async () => {
    const el = input();
    draw(ui.Keyboard, { layout: ui.latinKeys, for: 'field' });
    await settle();
    expect(keyOf('Capitals').getAttribute('aria-pressed')).toBe('false');
    await press('Capitals');
    expect(keyOf('Capitals').getAttribute('aria-pressed')).toBe('true');
    await press('M', 'i', '123, digits and signs', '4', 'At sign', 'ABC, letters', 'o');
    expect(el.value).toBe('Mi4@o');
    // Shift again takes the capitals away without a letter
    await press('Capitals', 'Capitals', 'a', 'space', 'Comma');
    expect(el.value).toBe('Mi4@oa ,');
  });
  test('the marks of the hiragana change the letter before the caret', async () => {
    const el = input();
    draw(ui.Keyboard, { layout: ui.kanaKeys, for: 'field' });
    await settle();
    expect(named('On-screen keyboard').lang).toBe('ja');
    await press('は', '濁点', '半濁点', 'つ', '小さい文字', '濁点', '長音', '空白', '確定');
    expect(el.value).toBe('ぱっー\u3000');
  });
  test('the key that deletes acts at once and goes on while it is held', async () => {
    const el = input();
    el.value = 'abcdefgh';
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field' });
    await settle();
    const key = keyOf('Delete');
    key.dispatchEvent(pointer('pointerdown'));
    expect(el.value).toBe('abcdefg');
    await Bun.sleep(REPEAT_AFTER + REPEAT_EVERY * 2.5);
    key.dispatchEvent(pointer('pointerup'));
    key.dispatchEvent(byPointer());
    const left = el.value.length;
    expect(left).toBeLessThan(6);
    expect(left).toBeGreaterThan(1);
    await Bun.sleep(REPEAT_EVERY * 2);
    expect(el.value).toHaveLength(left);
    // A hold that the browser takes away ends too, and so does one whose keyboard goes
    key.dispatchEvent(pointer('pointerdown'));
    key.dispatchEvent(pointer('pointercancel'));
    key.dispatchEvent(pointer('pointerdown'));
    clear();
    await Bun.sleep(REPEAT_AFTER + REPEAT_EVERY);
    expect(el.value).toHaveLength(left - 2);
  });
  test('a finger that lifts beside the key, another button and another finger press nothing', async () => {
    const el = input();
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field' });
    await settle();
    const key = keyOf('5');
    key.getBoundingClientRect = () => new DOMRect(10, 10, 40, 40);
    key.dispatchEvent(pointer('pointerdown', { clientX: 20, clientY: 20 }));
    key.dispatchEvent(pointer('pointerup', { clientX: 80, clientY: 20 }));
    key.dispatchEvent(pointer('pointerdown', { button: 2, clientX: 20, clientY: 20 }));
    key.dispatchEvent(pointer('pointerup', { clientX: 20, clientY: 20 }));
    key.dispatchEvent(pointer('pointerdown', { clientX: 20, clientY: 20 }));
    key.dispatchEvent(pointer('pointerup', { pointerId: 2, clientX: 20, clientY: 20 }));
    expect(el.value).toBe('');
    key.dispatchEvent(pointer('pointerup', { clientX: 20, clientY: 20 }));
    // The click of that press, also where it lands on the key beside: the press may have moved the keys
    key.dispatchEvent(byPointer());
    keyOf('6').dispatchEvent(byPointer());
    expect(el.value).toBe('5');
    // Enter or Space: a click without a pointer, at any time
    key.click();
    expect(el.value).toBe('55');
    // A screen reader that only clicks
    await Bun.sleep(750);
    key.dispatchEvent(byPointer());
    expect(el.value).toBe('555');
  });
  test('every key is told to the app, also where there is no field', async () => {
    input().remove();
    const onKey = mock((_key: { type?: string; act?: string }) => undefined);
    draw(ui.Keyboard, { layout: ui.latinKeys, onKey, label: 'Keys' });
    await settle();
    await press('q', 'Delete', 'Enter');
    expect(named('Keys').getAttribute('role')).toBe('group');
    const told = onKey.mock.calls.map(
      ([key]: [{ type?: string; act?: string }]) => key.type ?? key.act,
    );
    expect(told).toEqual(['q', 'backspace', 'enter']);
  });
  test('a disabled keyboard has no key to press', async () => {
    input();
    draw(ui.Keyboard, { layout: ui.numberKeys, disabled: true, className: 'mine' });
    await settle();
    expect(all('button').every((el) => (el as HTMLButtonElement).disabled)).toBe(true);
    expect(named('On-screen keyboard').className).toContain('mine');
  });
});
