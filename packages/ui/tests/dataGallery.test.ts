/** The table, the tree, the long list and what makes a value of its own, compiled for each framework, in a real Chrome. */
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
  const data = () => pages.read('#data > output:last-child');
  const press = async (...keys: Parameters<typeof view.press>[0][]) => {
    // oxlint-disable-next-line no-restricted-syntax -- キーは順に押す
    for (const key of keys) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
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

  test('on a phone the names of the rows can be read, and stay in sight', async () => {
    await pages.load(framework);
    await data();
    const width = (px: number) =>
      view.cdp('Emulation.setDeviceMetricsOverride', {
        width: px,
        height: 600,
        deviceScaleFactor: 1,
        mobile: false,
      });
    /** Of each table, moved to its end: whether the name has its 10em, and how far it and its title are from the edge. */
    const names = () =>
      run(`[...document.querySelectorAll('#tasks table')].map((table) => {
        const box = table.parentElement;
        box.scrollLeft = 10000;
        const name = table.querySelector('tbody th');
        const title = table.querySelectorAll('thead th')[name.cellIndex];
        const from = (el) => Math.round(el.getBoundingClientRect().left - box.getBoundingClientRect().left);
        const { fontSize, paddingLeft, paddingRight } = getComputedStyle(name);
        const room = name.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
        const isWide = room >= Math.floor(10 * parseFloat(fontSize)) - 1;
        return { moves: box.scrollLeft > 10, isWide, name: from(name), title: from(title) };
      })`);
    try {
      await width(320);
      const readable = { moves: true, isWide: true, name: 0, title: 0 };
      expect(await names()).toEqual([readable, readable, readable]);
      // A short name takes no more room than it needs
      const short = await run(`[...document.querySelectorAll('#short table')].map(
        (table) => table.querySelector('tbody th').offsetWidth < 100)`);
      expect(short).toEqual([true, true]);
      // What the keyboard comes to is moved out from under the names
      const [button, name] = ['button', 'tbody th'].map(
        (at) => `document.querySelector('#tasks ${at}').getBoundingClientRect()`,
      );
      await run(`document.querySelector('#tasks button').focus()`);
      expect(await run(`${button}.left >= ${name}.right`)).toBe(true);
    } finally {
      await view.cdp('Emulation.clearDeviceMetricsOverride');
    }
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

  const made = () => pages.read('#made');
  test('a color is chosen, and keeps the hue that a gray does not have', async () => {
    await pages.load(framework);
    await data();
    await run(`document.querySelector('[aria-label="Hue"]').focus()`);
    await press('End');
    expect(await made()).toMatchObject({ 0: '#808080' });
    await run(`document.querySelector('[aria-label="Saturation"]').focus()`);
    await press('End');
    expect(await made()).toMatchObject({ 0: '#800000' });
    expect(await run(`document.querySelector('[aria-label="Hue"]').value`)).toBe('360');
    await run(`document.querySelector('[aria-label="Hex"]').select()`);
    await view.type('#00FF7f');
    await data();
    expect(await made()).toMatchObject({ 0: '#00ff7f' });
    expect(await run(`getComputedStyle(document.querySelector('#data stop')).stopColor`)).toBe(
      'rgb(255, 0, 0)',
    );
  });

  test('files are dropped, and the wrong kinds are refused', async () => {
    await pages.load(framework);
    await data();
    const drop = (name: string, type: string) =>
      run(`(() => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(['x'], '${name}', { type: '${type}' }));
        const zone = document.querySelector('[role="group"][aria-label="Pictures here"]');
        for (const kind of ['dragover', 'drop'])
          zone.dispatchEvent(new DragEvent(kind, { dataTransfer, bubbles: true, cancelable: true }));
      })()`);
    await drop('cat.png', 'image/png');
    expect(await made()).toMatchObject({ 1: ['cat.png'] });
    await drop('cat.pdf', 'application/pdf');
    expect(await made()).toMatchObject({ 1: ['not cat.pdf'] });
  });

  test('rows are put in order with the pointer and with the keys', async () => {
    await pages.load(framework);
    await data();
    const handle = `document.querySelector('[aria-label="Move Fruit"]')`;
    await run(`(() => {
      const handle = ${handle};
      const { top, height } = handle.closest('ul').lastElementChild.getBoundingClientRect();
      const at = (clientY) => ({ clientY, button: 0, bubbles: true });
      handle.dispatchEvent(new PointerEvent('pointerdown', at(0)));
      window.dispatchEvent(new PointerEvent('pointermove', at(top + height)));
      window.dispatchEvent(new PointerEvent('pointerup', at(top + height)));
    })()`);
    expect(await made()).toMatchObject({ 2: ['Nuts', 'Fruit'] });
    await run(`${handle}.focus()`);
    await press('ArrowUp');
    expect(await made()).toMatchObject({ 2: ['Fruit', 'Nuts'] });
    expect(await run('document.activeElement.ariaLabel')).toBe('Move Fruit');
  });
});
