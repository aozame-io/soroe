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
    expect(await seen('[popover="auto"]')).toBe(false);
    await press('Size…');
    expect(await seen('[popover="auto"]')).toBe(true);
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
      for (const key of keys) {
        // oxlint-disable-next-line no-await-in-loop -- キーは順に押す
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
});
