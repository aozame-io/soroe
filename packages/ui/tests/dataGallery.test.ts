/** The table, the tree and the long list, compiled for each framework, in a real Chrome. */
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
  const data = () => pages.read('#data > output');
  const press = async (...keys: Parameters<typeof view.press>[0][]) => {
    for (const key of keys) {
      // oxlint-disable-next-line no-await-in-loop -- キーは順に押す
      await view.press(key);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await data();
    }
  };
  const run = async (script: string): Promise<unknown> => {
    const value = await view.evaluate(script);
    await data();
    return value;
  };

  test('a table is sorted, and its rows are chosen', async () => {
    await pages.load(framework);
    await data();
    const sorted = { column: 'name', direction: 'descending' };
    await run(`document.querySelector('#data th button').click()`);
    await run(`document.querySelector('#data th button').click()`);
    await run(`document.querySelector('[aria-label="Choose Apple"]').click()`);
    expect(await data()).toEqual([sorted, ['a'], [], null]);
    const box = `document.querySelector('[aria-label="Choose all"]')`;
    expect(await run(`${box}.indeterminate`)).toBe(true);
    await run(`${box}.click()`);
    expect(await data()).toEqual([sorted, ['b', 'a'], [], null]);
    expect(await run(`${box}.checked && !${box}.indeterminate`)).toBe(true);
    await run(`${box}.click()`);
    expect(await data()).toEqual([sorted, [], [], null]);
  });

  test('a tree opens and closes with the keys', async () => {
    await pages.load(framework);
    await data();
    const focused = () => run('document.activeElement.textContent');
    await run(`document.querySelector('#data [role="tree"] [tabindex="0"]').focus()`);
    await press('ArrowRight', 'ArrowRight', 'ArrowDown');
    expect(await focused()).toBe('Banana');
    await press('Enter');
    expect(await data()).toMatchObject([null, [], ['fruit'], 'b']);
    await press('ArrowLeft', 'ArrowLeft', 'n');
    expect(await focused()).toBe('Nuts');
    expect(await data()).toMatchObject([null, [], [], 'b']);
  });

  test('a long list draws what is in sight, and keeps what has the focus', async () => {
    await pages.load(framework);
    await data();
    const list = `document.querySelector('#data [role="region"][aria-label="Lines"]')`;
    const count = () => run(`${list}.querySelectorAll('button').length`);
    expect(await count()).toBe(9);
    await run(`${list}.querySelector('button').focus()`);
    await run(`${list}.scrollTop = 10000`);
    expect(await run(`${list}.innerText.includes('line-501')`)).toBe(true);
    expect(await run('document.activeElement.textContent')).toBe('line-1');
    expect(await count()).toBe(14);
    await run('document.activeElement.blur()');
    expect(await count()).toBe(13);
  });
});
