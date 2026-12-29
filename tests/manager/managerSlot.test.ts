/** The places where Preact's drawing and an addon's nodes take turns, the brand and the toast. */
import { beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import type { Slot } from '../../src/client/manager/slot';
// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as Ui from '../../src/client/manager/ui';
import { jsx, useEffect, useState } from '../../vendor/preact';
import { flush, setupDom, waitFor } from '../dom';
import { managerConfigScript } from '../managerBoot';

setupDom(managerConfigScript());

let box: HTMLElement;
let place: Slot;
let ui: typeof Ui;
const log: string[] = [];

/** Counts its own drawings, and says when it comes and goes. */
function Counter({ name }: { name: string }) {
  const [clicks, setClicks] = useState(0);
  useEffect(() => {
    log.push(`${name} in`);
    return () => {
      log.push(`${name} out`);
    };
  }, [name]);
  return jsx('button', { onClick: () => setClicks(clicks + 1), children: `${name} ${clicks}` });
}
const counter = (name: string) => jsx(Counter, { name });

beforeAll(async () => {
  ui = await import('../../src/client/manager/ui');
});
beforeEach(async () => {
  const { slot } = await import('../../src/client/manager/slot');
  box = document.createElement('div');
  box.append('before');
  document.body.append(box);
  place = slot(box);
  log.length = 0;
});

describe('a slot', () => {
  test('a drawing takes the place of what was there, and keeps its state when drawn again', async () => {
    place.show(counter('a'));
    expect(box.textContent).toBe('a 0');
    box.querySelector('button')?.click();
    await flush();
    place.show(counter('a'));
    await waitFor(() => log.length > 0);
    expect(box.textContent).toBe('a 1');
    expect(log).toEqual(['a in']);
  });

  test('a node of an addon ends the drawing, and a drawing ends the node', async () => {
    place.show(counter('a'));
    await waitFor(() => log.length === 1);
    const node = document.createElement('p');
    place.show(node);
    expect([...box.childNodes]).toEqual([node]);
    await waitFor(() => log.length === 2);
    expect(log).toEqual(['a in', 'a out']);
    place.show(counter('b'));
    await waitFor(() => log.length === 3);
    expect(box.textContent).toBe('b 0');
    expect(node.isConnected).toBe(false);
    place.clear();
    expect(box.childNodes).toHaveLength(0);
    await waitFor(() => log.at(-1) === 'b out');
    place.show('text');
    expect(box.textContent).toBe('text');
    place.show(null);
    expect(box.textContent).toBe('');
  });

  test('the node that is shown already is not moved, unless there is more beside it', () => {
    const node = document.createElement('p');
    place.show(node);
    const replaced = spyOn(box, 'replaceChildren');
    place.show(node);
    expect(replaced).not.toHaveBeenCalled();
    box.append('more');
    place.show(node);
    expect(box.childNodes).toHaveLength(1);
    place.show(document.createElement('hr'));
    expect(box.innerHTML).toBe('<hr>');
    replaced.mockRestore();
  });
});

test('the brand: a mark and the title, or an image, linked to the start or elsewhere', () => {
  const link = (): HTMLAnchorElement | null =>
    document.querySelector<HTMLAnchorElement>('.soroe-logo');
  ui.renderBrand({ title: 'Shop' });
  expect(link()?.textContent).toBe('Shop');
  expect(link()?.title).toBe('Shop');
  expect(link()?.querySelectorAll('svg path')).toHaveLength(2);
  expect([link()?.getAttribute('href'), link()?.hasAttribute('target')]).toEqual(['./', false]);
  ui.renderBrand({ title: 'Shop', image: '/logo.svg', url: 'https://shop.test', target: '_top' });
  expect([link()?.getAttribute('href'), link()?.target]).toEqual(['https://shop.test', '_top']);
  expect(link()?.textContent).toBe('');
  expect(link()?.querySelector('img')?.alt).toBe('Shop');
});

test('a second toast stays for its own time', async () => {
  const toast = (): boolean =>
    document.querySelector('.soroe-toast')?.classList.contains('is-visible') === true;
  expect(toast()).toBe(false);
  // a text stays for 100 ms per letter at least
  ui.notify('1', 20);
  expect(toast()).toBe(true);
  ui.notify('second', 60_000);
  await Bun.sleep(140);
  expect(toast()).toBe(true);
  expect(document.querySelector('.soroe-toast')?.textContent).toBe('second');
  ui.notify('third', 0);
  await waitFor(() => !toast()); // how soon a timer comes is up to how busy the machine is
});

test('what only some pages need is hidden at the start', () => {
  expect(
    [ui.banner, ui.showSidebar, ui.compareLayer, ui.compareBar].map((el) => el.hidden),
  ).toEqual([true, true, true, true]);
  expect(ui.app.classList.contains('soroe-app')).toBe(true);
});
