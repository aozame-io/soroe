/** Dates whose value the app changes from outside: the calendar and the typed parts follow it. */
import { afterEach, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { get, standInForPopovers } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const LABELS = { locale: 'en', today: '2026-12-22', previousLabel: 'Back', nextLabel: 'On' };
const click = async (selector: string): Promise<void> => {
  get(selector).click();
  await flush(60);
};
const at = (): string | undefined => get('[data-day][tabindex="0"]').dataset['day'];

/** The app: buttons that set the value to another day and to none. */
function appWith(
  view: (value: string | undefined, set: (v: string | undefined) => void) => ComponentChildren,
) {
  return () => {
    const [value, setValue] = useState<string | undefined>('2026-12-31');
    return [
      view(value, setValue),
      jsx('button', { id: 'other', onClick: () => setValue('2030-03-05'), children: 'other' }),
      jsx('button', { id: 'none', onClick: () => setValue(undefined), children: 'none' }),
      jsx('button', { id: 'back', onClick: () => setValue('2026-12-31'), children: 'back' }),
    ];
  };
}

test('a calendar goes to a value that comes from outside, also after its months were turned', async () => {
  const App = appWith((value, onChange) => jsx(ui.Calendar, { ...LABELS, value, onChange }));
  await draw(jsx(App, {}));
  expect(at()).toBe('2026-12-31');
  await click('button[aria-label="On"]');
  expect(at()).toBe('2027-01-31');
  await click('#other');
  expect(at()).toBe('2030-03-05');
  // Turned again, it stays where the reader went while the value is the same
  await click('button[aria-label="Back"]');
  expect(at()).toBe('2030-02-05');
  await click('#other');
  expect(at()).toBe('2030-02-05');
});

test('typed parts give way to a value from outside, and do not come back when it is emptied', async () => {
  standInForPopovers();
  const App = appWith((value, onChange) =>
    jsx(ui.DatePicker, { ...LABELS, openLabel: 'Open', 'aria-label': 'Day', value, onChange }),
  );
  await draw(jsx(App, {}));
  const parts = (): string =>
    [...document.querySelectorAll<HTMLInputElement>('[aria-label$=" Day"][data-part]')]
      .map((el) => el.value)
      .join('/');
  expect(parts()).toBe('12/31/2026');
  // The reader empties the month: no date, and what is typed stays
  const month = get('[aria-label="month Day"]') as HTMLInputElement;
  month.value = '';
  month.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await flush(60);
  expect(parts()).toBe('/31/2026');
  await click('#other');
  expect(parts()).toBe('03/05/2030');
  await click('#none');
  expect(parts()).toBe('//');
});
