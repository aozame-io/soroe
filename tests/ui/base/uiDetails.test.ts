/** Small promises of single components that no other test held them to. Found by planting bugs. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { followDrag } from '../../../packages/ui/jsx/lib/reorder';
import type { ShowToast } from '../../../packages/ui/jsx/lib/useToast';
import { standInForPopovers } from '../../chooseLists';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { holdPopover, placeFor } = await import('../../../packages/ui/jsx/lib/popup');
const { numberIn } = await import('../../../packages/ui/jsx/lib/typing');

beforeEach(standInForPopovers);
afterEach(clear);

describe('toasts', () => {
  async function toasts(): Promise<ShowToast> {
    let toast: ShowToast | undefined;
    function Page() {
      toast = ui.useToast();
      return null;
    }
    draw(ui.Toasts, { children: jsx(Page, {}) });
    await flush();
    if (toast === undefined) throw new Error('no toasts');
    return toast;
  }
  const shown = (): string | null => one('[role="status"]').textContent;

  test('what is undone is done once, and its toast goes', async () => {
    const onPress = mock((): void => undefined);
    const toast = await toasts();
    toast('Deleted', { action: { label: 'Undo', onPress } });
    toast('Saved');
    await flush();
    all('button')
      .find((el) => el.textContent === 'Undo')
      ?.click();
    await flush();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('Saved');
  });

  test('each stays as long as it was given, the others six seconds', async () => {
    const toast = await toasts();
    toast('Short', { seconds: 0.05 });
    toast('Usual');
    await flush();
    expect(shown()).toBe('ShortUsual');
    await waitFor(() => shown() === 'Usual');
    await flush(100);
    expect(shown()).toBe('Usual');
  });
});

describe('a drag that is over', () => {
  const point = (kind: string, clientY: number): boolean =>
    globalThis.dispatchEvent(Object.assign(new Event(kind), { clientY }));
  const escape = (): boolean =>
    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));

  test('gives Escape back to the page', () => {
    const on = { move: mock(), drop: mock(), stop: mock() };
    followDrag(0, on);
    point('pointermove', 20);
    point('pointerup', 20);
    expect(on.drop.mock.calls).toEqual([[20]]);
    expect(escape()).toBe(true);
    expect(on.stop).toHaveBeenCalledTimes(1);
  });

  test('while it goes on, Escape ends it and nothing is moved', () => {
    const on = { move: mock(), drop: mock(), stop: mock() };
    followDrag(0, on);
    expect(escape()).toBe(true); // only pressed so far: not a drag
    point('pointermove', 20);
    expect(escape()).toBe(false);
    point('pointerup', 20);
    expect(on.drop).not.toHaveBeenCalled();
    expect(on.stop).toHaveBeenCalledTimes(1);
  });
});

test('an item dragged up goes where it is dropped', () => {
  type Item = { id: string; title: string };
  const onOrder = mock((_items: readonly Item[]): void => undefined);
  const items = ['a', 'b', 'c'].map((id) => ({ id, title: id }));
  draw(ui.SortableList<Item>, {
    label: 'Order',
    moveLabel: (title: string) => `Move ${title}`,
    upLabel: 'Up',
    downLabel: 'Down',
    items,
    onOrder,
    children: ({ title }: Item) => title,
  });
  all('li').forEach((row, i) => {
    row.getBoundingClientRect = () => new DOMRect(0, i * 30, 100, 30);
  });
  const point = (kind: string, clientY: number, on: EventTarget): boolean =>
    on.dispatchEvent(Object.assign(new Event(kind, { bubbles: true }), { clientY, button: 0 }));
  point('pointerdown', 75, named('Move c'));
  point('pointermove', 40, globalThis); // above the middle of the second, at 45
  point('pointerup', 40, globalThis);
  expect(onOrder.mock.calls.map(([now]) => now.map(({ id }) => id))).toEqual([['a', 'c', 'b']]);
});

describe('a popup', () => {
  const at = { left: 100, right: 140, top: 100, bottom: 120, width: 40 };
  const below = { side: 'below', align: 'start' } as const;

  test('that just fits below stays below', () => {
    const popup = { width: 100, height: 50 };
    // 120 + the gap of 6 + 50 = 176
    expect(placeFor(at, popup, below, { width: 300, height: 176 }).top).toBe(126);
    expect(placeFor(at, popup, below, { width: 300, height: 175 }).top).toBe(44);
  });

  test('is let go for good: a later opening tells nobody', () => {
    const panel = document.createElement('div');
    const onToggle = mock((): void => undefined);
    const letGo = holdPopover(panel, 'start', onToggle);
    panel.dispatchEvent(new Event('toggle'));
    expect(onToggle).toHaveBeenCalledTimes(1);
    letGo();
    panel.dispatchEvent(new Event('toggle'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

test('a text without digits is no number, in whatever script the digits are', () => {
  expect([numberIn(undefined), numberIn(''), numberIn('dd')]).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
  expect([numberIn('0'), numberIn('٢٢'), numberIn('２０２６'), numberIn('1 2')]).toEqual([
    0, 22, 2026, 12,
  ]);
});

describe('a calendar', () => {
  const month = { today: '2026-12-22', value: undefined, onChange: mock() };
  const heads = (): (string | null)[] => all('thead th').map((el) => el.textContent);
  const names = (locale: string, weekday: 'narrow' | 'short'): string[] => {
    const name = new Intl.DateTimeFormat(locale, { weekday, timeZone: 'UTC' });
    // 2026-12-06 is a Sunday
    return [6, 7, 8, 9, 10, 11, 12].map((day) => name.format(Date.UTC(2026, 11, day)));
  };

  test('names the days of the week in short, and by a letter where short names are long', () => {
    draw(ui.Calendar, { ...month, locale: 'en', weekStart: 0 as const });
    expect(heads()).toEqual(names('en', 'short'));
    draw(ui.Calendar, { ...month, locale: 'th', weekStart: 0 as const });
    expect(heads()).toEqual(names('th', 'narrow'));
  });

  test('marks only the days that have a note, and says the note with the day', () => {
    const noteOf = (day: string): string | undefined =>
      day === '2026-12-25' ? 'Christmas' : undefined;
    draw(ui.Calendar, { ...month, locale: 'en', noteOf });
    expect(all('.is-noted').map((el) => el.dataset['day'])).toEqual(['2026-12-25']);
    expect(one('[data-day="2026-12-25"]').getAttribute('aria-label')).toEndWith(', Christmas');
    expect(one('[data-day="2026-12-24"]').getAttribute('aria-label')).not.toContain(',  ');
  });
});

describe('fields', () => {
  test('the part of a date that gets the focus is selected, so that typing replaces it', () => {
    const select = spyOn(HTMLInputElement.prototype, 'select');
    draw(ui.DateField, {
      locale: 'en-GB',
      'aria-label': 'Day',
      value: '2026-12-22',
      onChange: mock((): void => undefined),
    });
    const [day] = all('input[data-part]');
    day?.dispatchEvent(new FocusEvent('focus'));
    expect(select.mock.contexts).toEqual([day]);
    select.mockRestore();
  });

  test('a code is typed on the keys for numbers', () => {
    draw(ui.CodeField, { 'aria-label': 'Code' });
    expect(one('input').getAttribute('inputmode')).toBe('numeric');
  });

  test('a search field shows its own words while it is empty', () => {
    draw(ui.SearchField, { 'aria-label': 'Search', placeholder: 'Find a page' });
    expect(one('input').getAttribute('placeholder')).toBe('Find a page');
  });

  test('of two ends at the far end of a slider, the lower one is on top', () => {
    const ends = (value: readonly [number, number]): boolean[] => {
      draw(ui.RangeSlider, { label: 'Price', value, onChange: mock() });
      return all('input').map((el) => el.classList.contains('is-over'));
    };
    expect(ends([100, 100])).toEqual([true, false]);
    expect(ends([0, 0])).toEqual([false, false]);
  });
});

describe('what a form must not be sent by', () => {
  const types = (): (string | null)[] => all('button').map((el) => el.getAttribute('type'));
  test('the colors to pick', () => {
    const swatches = [{ value: '#f00', title: 'Red' }];
    const partLabels = { h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' };
    draw(ui.ColorPicker, {
      label: 'Accent',
      value: '#ff0000',
      onChange: mock(),
      partLabels,
      swatches,
    });
    expect(types()).toEqual(['button']);
    // The samples are colors only: the names are on the buttons
    expect(all('svg').filter((el) => el.getAttribute('aria-hidden') !== 'true')).toEqual([]);
  });
  test('the actions of a menu', () => {
    draw(ui.MenuItem, { title: 'Copy' });
    expect(types()).toEqual(['button']);
  });
  test('the button that closes a drawer, under the name it was given', () => {
    draw(ui.Drawer, { id: 'd', title: 'Pages', closeLabel: 'Shut' });
    expect(named('Shut').getAttribute('type')).toBe('button');
    draw(ui.Drawer, { id: 'd', title: 'Pages' });
    expect(named('Close').getAttribute('commandfor')).toBe('d');
  });
});
