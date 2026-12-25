/** The on-screen keyboard: where the keys stand, mixing them, and going through them with the arrows. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../dom';
import { all, draw, named } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { input, keyOf, lastField, press, settle, tidy } = await import('./keyboardStage');
const { rowsOf, columnsOf } = await import('../../../packages/ui/jsx/lib/keyboardRows');
const { keyBeside } = await import('../../../packages/ui/jsx/lib/keyboardNav');

afterEach(tidy);

describe('the places of the keys', () => {
  test('a layout of the app: gaps keep their room, and the widest row says how many columns', async () => {
    input();
    const layout = {
      planes: {
        one: [['a', '', { span: 2 }], [{ type: 'b', span: 2.5, pressed: true, tone: 'accent' }]],
        two: [['c', 'd', 'e', 'f', 'g']],
      },
    } as const;
    expect(columnsOf(layout)).toBe(5);
    expect(columnsOf({ planes: {} })).toBe(1);
    draw(ui.Keyboard, { layout, for: 'field' });
    await settle();
    const pad = named('On-screen keyboard');
    expect(pad.style.getPropertyValue('--key-columns')).toBe('5');
    expect([...(pad.firstElementChild?.children ?? [])].map((el) => el.tagName)).toEqual([
      'BUTTON',
      'SPAN',
      'SPAN',
    ]);
    const wide = keyOf('b');
    expect([wide.style.getPropertyValue('--key-span'), wide.getAttribute('aria-pressed')]).toEqual([
      '2.5',
      'true',
    ]);
    expect(wide.className).toBe('soroe-key is-accent');
    // A plane that is not there, and a keyboard without one
    draw(ui.Keyboard, { layout: { planes: {} } });
    expect(all('button')).toEqual([]);
  });
  test('mixed keys: the digits change places, the other keys and the widths stay', async () => {
    input();
    const plane = ui.numberKeys.planes['digits'] ?? [];
    const mixed = rowsOf(plane, [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]).flat();
    expect(mixed.map((key) => key.type ?? key.act ?? '')).toEqual([
      '0',
      '9',
      '8',
      '7',
      '6',
      '5',
      '4',
      '3',
      '2',
      '',
      '1',
      'backspace',
    ]);
    expect(rowsOf(plane, []).flat()[0]).toEqual({ type: '1' });
    const spans = rowsOf([['a', { type: 'b', span: 2 }]], [2, 1]).flat();
    expect(spans).toEqual([{ type: 'b' }, { type: 'a', span: 2 }]);
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field', shuffle: true });
    // Until the keys are mixed there is nothing to press: a server knows no order
    expect(named('On-screen keyboard').className).toContain('is-hidden');
    expect((keyOf('1') as HTMLButtonElement).disabled).toBe(true);
    await settle();
    expect(named('On-screen keyboard').className).not.toContain('is-hidden');
    expect(
      all('button')
        .map((el) => el.textContent)
        .filter((text) => text !== '')
        .toSorted(),
    ).toEqual('0 1 2 3 4 5 6 7 8 9'.split(' '));
    await press('7');
    expect(lastField().value).toBe('7');
  });
  test('Tab reaches one key, and the arrows go from key to key', async () => {
    input();
    draw(ui.Keyboard, { layout: ui.numberKeys, for: 'field' });
    await settle();
    const stops = (): (string | null)[] =>
      all('button')
        .filter((el) => el.tabIndex === 0)
        .map((el) => el.textContent);
    expect(stops()).toEqual(['1']);
    // Each key is 40 wide, in its row and column
    for (const [r, row] of [...named('On-screen keyboard').children].entries()) {
      for (const [c, el] of [...row.children].entries()) {
        el.getBoundingClientRect = () => new DOMRect(c * 50, r * 50, 40, 40);
      }
    }
    const hit = (key: string): boolean => {
      const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      return document.activeElement?.dispatchEvent(e) === false;
    };
    keyOf('5').focus();
    await settle();
    expect(stops()).toEqual(['5']);
    const walked = ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowUp'].map(
      (key) => [hit(key), document.activeElement?.textContent],
    );
    expect(walked).toEqual([
      [true, '6'],
      [true, '9'],
      [true, ''],
      [true, '0'],
      [true, '8'],
      [true, '5'],
    ]);
    // At an edge, and for another key, nothing moves and the page may scroll
    keyOf('1').focus();
    expect([hit('ArrowLeft'), hit('ArrowUp'), hit('a')]).toEqual([false, false, false]);
    expect(document.activeElement?.textContent).toBe('1');
    lastField().focus();
    expect(hit('ArrowRight')).toBe(false);
    const alone = document.createElement('button');
    expect(keyBeside(alone, 'ArrowLeft')).toBeUndefined();
    document.body.append(alone);
    expect(keyBeside(alone, 'ArrowDown')).toBeUndefined();
    alone.remove();
  });
});
