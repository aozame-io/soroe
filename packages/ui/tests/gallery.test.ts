/** The components that only the library has, compiled for each framework, in a real Chrome. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
let view: Bun.WebView;
beforeAll(async () => {
  pages = await openPages();
  ({ view } = pages);
});
afterAll(() => pages.close());

describe.each(FRAMEWORKS)('%s', (framework) => {
  const load = () => pages.load(framework);
  const gallery = () => pages.read('#gallery > output');

  test('the other components of the library report what the user does', async () => {
    await load();
    await gallery();
    const press = (...names: string[]) =>
      view.evaluate(`${JSON.stringify(names)}.forEach((name) =>
        [...document.querySelectorAll('#gallery :is(button, a, input)')]
          .find((el) => (el.ariaLabel ?? el.textContent) === name || el.value === name).click())`);
    await press('Clear', 'More copies', 'More copies', 'm', 'Bold', 'Next', 'Remove new');
    expect(await gallery()).toEqual({
      words: '',
      copies: '2',
      volume: 40,
      price: [20, 60],
      size: 'm',
      bold: true,
      page: 3,
      tags: ['docs'],
      toast: true,
    });
    await view.evaluate('document.querySelector("#gallery [type=range]").focus()');
    await view.press('ArrowRight');
    await press('Close the toast', 'Show password');
    await Bun.sleep(300); // the toast fades out first
    expect(await gallery()).toMatchObject({ volume: 41, toast: false });
    const seen = (selector: string) =>
      view.evaluate<boolean>(
        `document.querySelector(${JSON.stringify(selector)}).checkVisibility()`,
      );
    expect(
      await view.evaluate<string>(
        `document.querySelector('#gallery [aria-label="Password"]').type`,
      ),
    ).toBe('text');
    expect(await seen('[role="dialog"][aria-label="Size"]')).toBe(false);
    await press('Size…');
    expect(await seen('[role="dialog"][aria-label="Size"]')).toBe(true);
    await view.press('Tab');
    await view.evaluate(`document.querySelector('[aria-label="Share"]').focus()`);
    await gallery();
    expect(await seen('[role="tooltip"]')).toBe(true);
  });

  test('lists are chosen from by typing and with the keys', async () => {
    await load();
    await gallery();
    const chosen = () => pages.read('#chosen');
    const focus = (name: string) =>
      view.evaluate(`document.querySelector('#gallery [aria-label="${name}"]').focus()`);
    const press = async (...keys: Parameters<typeof view.press>[0][]) => {
      // oxlint-disable-next-line no-restricted-syntax -- キーは順に押す
      for (const key of keys) {
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await view.press(key);
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await gallery();
      }
    };
    await focus('Fruit');
    await view.type('an');
    await press('ArrowDown', 'Enter');
    await focus('Fruits');
    await press('ArrowDown', 'Enter', 'ArrowDown', 'Enter', 'Escape', 'Backspace');
    await focus('Rich');
    await press('ArrowDown', 'End', 'Enter');
    await focus('Listed');
    await press('ArrowDown', ' ');
    expect(await chosen()).toEqual(['Banana', ['Apple'], 'Cherry', ['Banana']]);
    await view.evaluate('document.querySelector("#palette").showModal()');
    await view.type('lar');
    await press('Enter');
    expect(await view.evaluate<boolean>('document.querySelector("#palette").open')).toBe(false);
    expect(await gallery()).toMatchObject({ size: 'l' });
  });

  test('days are typed, or chosen from a calendar with the keys', async () => {
    await load();
    const days = () => pages.read('#days');
    const press = async (...keys: Parameters<typeof view.press>[0][]) => {
      // oxlint-disable-next-line no-restricted-syntax -- キーは順に押す
      for (const key of keys) {
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await view.press(key);
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await days();
      }
    };
    const open = async (name: string): Promise<void> => {
      await days();
      await view.evaluate(
        `(() => { const el = document.querySelector('[aria-label="${name}"]'); el.scrollIntoView({ block: 'center' }); el.focus(); })()`,
      );
      await press('Enter');
    };
    const focused = () => view.evaluate<string>('document.activeElement.ariaLabel');
    await open('Open the calendar');
    expect(await focused()).toBe('Thursday, December 31, 2026');
    await press('ArrowRight', 'ArrowDown');
    expect(await focused()).toBe('Friday, January 8, 2027');
    await press('Enter');
    expect(await focused()).toBe('Open the calendar');
    expect(await days()).toEqual(['2027-01-08', null, null, '09:30', '2026-12-15']);
    await open('Open the stay');
    await press('Enter', 'ArrowUp', 'Enter');
    expect(await days()).toEqual(['2027-01-08', '2026-12-15', '2026-12-22', '09:30', '2026-12-15']);
    // Part by part, in the order of the language: an unfinished date is no date, and what is typed stays
    const part = (name: string) =>
      view.evaluate(`document.querySelector('[aria-label="${name}"]').focus()`);
    await part('month From');
    await press('Backspace');
    expect(await days()).toEqual(['2027-01-08', null, '2026-12-22', '09:30', '2026-12-15']);
    await press('1', '1');
    expect(await focused()).toBe('day From');
    await press('4');
    expect(await focused()).toBe('year From');
    expect(await days()).toEqual(['2027-01-08', '2026-11-04', '2026-12-22', '09:30', '2026-12-15']);
    await press('ArrowLeft', 'ArrowDown', 'ArrowLeft', 'ArrowUp');
    expect((await days()) as unknown[]).toContain('2026-12-03');
    // 15 is three in the afternoon
    await part('hour Time');
    await press('1', '5');
    expect(await focused()).toBe('minute Time');
    expect((await days()) as unknown[]).toContain('15:30');
    expect(
      await view.evaluate<string>(
        `[...document.querySelectorAll('[aria-label="Time"] [data-part]')].map((el) => el.value).join()`,
      ),
    ).toBe('03,30,pm');
    // The browser's own field keeps a half-typed date too
    await part('Native');
    await press('Backspace');
    expect(((await days()) as unknown[]).at(-1)).toBeNull();
    await press('1', '1');
    expect(((await days()) as unknown[]).at(-1)).toBe('2026-11-15');
    // Eight digits over a date that is there give that date, from one part to the next
    await part('month Day');
    await press('0', '2', '2', '9', '2', '0', '2', '8');
    expect(((await days()) as unknown[])[0]).toBe('2028-02-29');
  });
});
