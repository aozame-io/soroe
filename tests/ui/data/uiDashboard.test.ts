/** Widgets that the user moves, resizes and removes. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { DashboardItem, DashboardProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { layOut, point, press } from '../../dragPage';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(clear);

type Props = DashboardProps<DashboardItem>;
const ITEMS: readonly DashboardItem[] = [
  { id: 'a', title: 'Orders', titleHidden: true },
  { id: 'b', title: 'Sales', width: 2, height: 2 },
  { id: 'c', title: 'Pages' },
];
const show = (props: Partial<Props> = {}): void =>
  draw<Props>(ui.Dashboard<DashboardItem>, {
    label: 'Shop',
    items: ITEMS,
    children: ({ id }) => `in ${id}`,
    ...props,
  });
const edit = (props: Partial<Props> = {}) => {
  const onChange = mock((_items: DashboardItem[]): void => undefined);
  function Mine() {
    const [items, setItems] = useState(ITEMS);
    return jsx(ui.Dashboard<DashboardItem>, {
      label: 'Shop',
      items,
      editing: true,
      onChange: (next) => {
        setItems(next);
        onChange(next);
      },
      children: ({ id }) => `in ${id}`,
      ...props,
    });
  }
  draw(Mine, {});
  return onChange;
};
const ids = (items: readonly DashboardItem[] | undefined) => items?.map(({ id }) => id).join('');
const said = () => one('[role="status"]').textContent;
const key = (...how: Parameters<typeof press>): boolean => press(...how).defaultPrevented;

describe('a dashboard', () => {
  test('is a group with a list of widgets, each with a heading and its size', () => {
    show({ level: 3, actions: ({ id }) => (id === 'c' ? 'more' : undefined) });
    expect(named('Shop').getAttribute('role')).toBe('group');
    expect(all('h3').map((el) => el.textContent)).toEqual(['Orders', 'Sales', 'Pages']);
    expect(all('h3').map((el) => el.className)).toEqual([
      'soroe-hidden',
      'soroe-title',
      'soroe-title',
    ]);
    expect(all('li').map((el) => el.className)).toEqual([
      'soroe-widget',
      'soroe-widget is-2-wide is-2-high',
      'soroe-widget',
    ]);
    expect(all('.soroe-content').map((el) => el.textContent)).toEqual(['in a', 'in b', 'in c']);
    expect(all('.soroe-actions').map((el) => el.textContent)).toEqual(['', 'more']);
    expect(all('button')).toHaveLength(0);
  });
  test('says what the app wants when there is nothing on it', () => {
    show({ items: [], empty: 'Add a widget' });
    expect(named('Shop').textContent).toBe('Add a widget');
  });
});

describe('while it is edited', () => {
  test('every title shows, with a handle, a way out and a corner', () => {
    edit();
    expect(all('h2.soroe-title')).toHaveLength(3);
    expect(all('li')[0]?.querySelectorAll('button')).toHaveLength(3);
    expect([
      named('Move Orders').tagName,
      named('Remove Orders').tagName,
      named('Resize Orders').tagName,
    ]).toEqual(['BUTTON', 'BUTTON', 'BUTTON']);
  });
  test('the arrows on the handle move it, and say where it is', async () => {
    const onChange = edit();
    one('.soroe-widgets').style.display = 'flex'; // in rows, as the grid
    expect(key(named('Move Orders'), 'ArrowRight')).toBe(true);
    expect(ids(onChange.mock.calls[0]?.[0])).toBe('bac');
    await flush();
    expect(said()).toBe('Orders, 2 of 3');
    expect(key(named('Move Orders'), 'End')).toBe(true);
    expect(ids(onChange.mock.calls[1]?.[0])).toBe('bca');
    // Nowhere to go, and keys that are not for it
    expect(key(named('Move Orders'), 'ArrowDown')).toBe(true);
    expect(key(named('Move Orders'), 'x')).toBe(false);
    expect(key(named('Move Orders'), 'ArrowRight', { altKey: true })).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(2);
  });
  test('the arrows on the corner change its size, and keep the rest of the item', async () => {
    const onChange = edit();
    key(named('Resize Orders'), 'ArrowRight');
    expect(onChange.mock.calls[0]?.[0][0]).toEqual({
      id: 'a',
      title: 'Orders',
      titleHidden: true,
      width: 2,
      height: 1,
    });
    await flush();
    expect(said()).toBe('Orders, 2 wide, 1 high');
    key(named('Resize Orders'), 'ArrowUp');
    expect(key(named('Resize Orders'), 'x')).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
  test('a press on the handle shows buttons that do the same', async () => {
    const onChange = edit();
    named('Move Orders').click();
    await flush();
    expect(named('Move Orders').getAttribute('aria-pressed')).toBe('true');
    const steps = all('.soroe-buttons button');
    expect(
      steps.map((el) => [el.getAttribute('aria-label'), el.getAttribute('aria-disabled')]),
    ).toEqual([
      ['Move earlier', 'true'],
      ['Move later', null],
      ['Narrower', 'true'],
      ['Wider', null],
      ['Shorter', 'true'],
      ['Taller', null],
    ]);
    steps[0]?.click(); // it leads nowhere
    expect(onChange).not.toHaveBeenCalled();
    // oxlint-disable-next-line no-restricted-syntax -- each press is on what the one before has drawn
    for (const name of ['Move later', 'Wider', 'Taller']) {
      named(name).click();
      // oxlint-disable-next-line no-await-in-loop -- as above
      await flush(20);
    }
    expect(onChange.mock.calls.map(([items]) => ids(items))).toEqual(['bac', 'bac', 'bac']);
    expect(onChange.mock.calls[2]?.[0][1]).toMatchObject({ width: 2, height: 2 });
    expect(key(named('Move Orders'), 'Escape')).toBe(true);
    await flush();
    expect(all('.soroe-buttons')).toHaveLength(0);
    named('Move Orders').click();
    await flush();
    named('Move Orders').click();
    await flush();
    expect(all('.soroe-buttons')).toHaveLength(0);
  });
  test('the focus stays with the widget that moved, and goes on after one was removed', async () => {
    edit();
    const drop = async (name: string): Promise<string | null | undefined> => {
      named(name).focus();
      named(name).click();
      await flush(60);
      return document.activeElement?.getAttribute('aria-label');
    };
    named('Move Pages').focus();
    key(named('Move Pages'), 'Home');
    await flush(60);
    expect(all('h2').map((el) => el.textContent)).toEqual(['Pages', 'Orders', 'Sales']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Move Pages');
    expect(await drop('Remove Orders')).toBe('Remove Sales');
    expect(said()).toBe('Orders removed');
    expect(await drop('Remove Sales')).toBe('Remove Pages');
    expect(await drop('Remove Pages')).toBe('Shop');
  });
});

describe('with the pointer', () => {
  const pointer = (type: string, clientX: number, clientY: number, button = 0) =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      button,
      clientX,
      clientY,
    });
  /** a and b beside each other, c below; b is two wide and two high. */
  const start = () => {
    const onChange = edit();
    const places = [
      [0, 0, 100, 100],
      [100, 0, 200, 200],
      [0, 200, 100, 100],
    ] as const;
    places.forEach(([x, y, width, height], at) => {
      const el = all('li')[at];
      if (el !== undefined) el.getBoundingClientRect = () => new DOMRect(x, y, width, height);
    });
    return onChange;
  };
  const drag = async (name: string, to: [number, number], end = 'pointerup') => {
    named(name).dispatchEvent(pointer('pointerdown', 10, 10));
    dispatchEvent(pointer('pointermove', ...to));
    await flush();
    const seen = all('li').map((el) => el.className);
    dispatchEvent(pointer(end, ...to));
    await flush();
    return seen;
  };
  test('the others make way for a widget, and it goes there', async () => {
    const onChange = edit();
    const undo = layOut();
    const list = one('.soroe-widgets');
    Object.assign(list.dataset, { at: '0,0,200,20' });
    list.style.display = 'flex'; // in rows, as the grid
    const seen = () =>
      [...list.querySelectorAll<HTMLElement>('li:not([data-dragging])')]
        .map((el) => (el.dataset['dragRoom'] === undefined ? el.dataset['widget'] : '_'))
        .join('');
    await point('down', [10, 10], {}, named('Move Orders'));
    await point('move', [140, 10]);
    expect(seen()).toBe('bc_');
    await point('move', [60, 10]);
    expect(seen()).toBe('b_c');
    await point('up', [60, 10]);
    expect(ids(onChange.mock.calls[0]?.[0])).toBe('bac');
    await flush(20);
    expect([seen(), said()]).toEqual(['bac', 'Orders, 2 of 3']);
    // On its content nothing is taken, nor when it is not edited
    await point('down', [10, 10], {}, one('.soroe-content'));
    await point('move', [140, 10]);
    expect(seen()).toBe('bac');
    await point('up', [140, 10]);
    show();
    expect(all('[data-drag-item]')).toHaveLength(0);
    undo();
  });
  test('its corner changes the size in whole columns and rows, and shows it on the way', async () => {
    const onChange = start();
    const seen = await drag('Resize Sales', [110, 110]);
    expect(seen[1]).toContain('is-3-wide is-3-high');
    expect(onChange.mock.calls[0]?.[0][1]).toMatchObject({ id: 'b', width: 3, height: 3 });
    // Not far enough for a column: nothing is changed
    const same = await drag('Resize Sales', [30, 30]);
    expect(same[1]).toContain('is-3-wide is-3-high');
    expect(onChange).toHaveBeenCalledTimes(1);
  });
  test('nothing happens when the browser takes the pointer, or with another button', async () => {
    const onChange = start();
    await drag('Resize Sales', [280, 100], 'pointercancel');
    named('Resize Sales').dispatchEvent(pointer('pointerdown', 10, 10, 2));
    dispatchEvent(pointer('pointermove', 280, 100));
    dispatchEvent(pointer('pointerup', 280, 100));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('the periods beside the calendar of DateRangePicker', () => {
  const PRESETS = [
    { label: 'Last 7 days', value: { start: '2026-12-16', end: '2026-12-22' } },
    { label: 'This month', value: { start: '2026-12-01', end: '2026-12-31' } },
  ];
  test('are pressed when they are what is chosen, and choose with one press', async () => {
    const onChange = mock((_value: object): void => undefined);
    const hide = mock((): void => undefined);
    Object.assign(HTMLElement.prototype, { hidePopover: hide });
    draw(ui.DateRangePicker, {
      value: { start: '2026-12-16', end: '2026-12-22' },
      onChange,
      presets: PRESETS,
      today: '2026-12-22',
      locale: 'en-US',
    });
    await flush();
    const buttons = [...named('Periods').querySelectorAll('button')];
    expect(buttons.map((el) => el.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    buttons[1]?.click();
    expect(onChange).toHaveBeenCalledWith({ start: '2026-12-01', end: '2026-12-31' });
    expect(hide).toHaveBeenCalled();
    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
  });
  test('are not there without `presets`', () => {
    draw(ui.DateRangePicker, {
      value: { start: undefined, end: undefined },
      onChange: () => undefined,
    });
    expect(all('[aria-label="Periods"]')).toHaveLength(0);
  });
});

test('a dashboard has its words in each language', () => {
  const spoken = [en, ja, zhHans].map((words) => [
    words.resizeWidget('A'),
    words.resized('A', 2, 1),
    words.removed('A'),
  ]);
  expect(spoken).toEqual([
    ['Resize A', 'A, 2 wide, 1 high', 'A removed'],
    ['Aの大きさを変える', 'A、幅 2、高さ 1', 'Aを外しました'],
    ['调整A的大小', 'A，宽 2，高 1', '已移除A'],
  ]);
});
