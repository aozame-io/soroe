/** Finding a text on any page, and the small picture of the whole page. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, one } from '../../../tests/stage';
import { found } from '../src/editor/search';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import { canvas, clear, click, key, onScreen, open, said } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
const at = (x: number, y: number): string =>
  `x="${String(x)}" y="${String(y)}" width="100" height="40"`;
let two: Diagram;
beforeAll(async () => {
  two = await readDrawio(
    fileOf(
      cells(
        vertex('a', 'Send an email', '', at(0, 0)) +
          vertex('h', 'Hidden email', '', at(0, 100), ' visible="0"') +
          vertex('k', 'Locked email', 'locked=1;', at(0, 200)) +
          vertex(
            'b',
            '&lt;b&gt;E&lt;/b&gt;&lt;b&gt;mail&lt;/b&gt;&lt;br&gt;arrives',
            'html=1;',
            at(2000, 0),
          ),
      ),
      cells(vertex('c', 'ＥＭＡＩＬ list', '', at(0, 0))),
    ),
  );
});
afterEach(clear);

const write = async (text: string): Promise<void> => {
  const field = one('[role="search"] input');
  if (!(field instanceof HTMLInputElement)) throw new TypeError('no field');
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
};
const count = (): string => one('[role="search"] [role="status"]').textContent;

test('finds texts whatever their case, width and looks, without the hidden and the locked', () => {
  expect(found(two, ' email ').map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  expect(found(two, 'mail arrives').map(({ id }) => id)).toEqual(['b']);
  expect(found(two, '  ')).toEqual([]);
});

describe('the search', () => {
  test('Ctrl+F opens it, Enter goes on through the pages, and Escape goes back to the drawing', async () => {
    await open({ diagram: two });
    canvas().focus();
    expect(await key('f', { ctrlKey: true })).toBe(true);
    await flush();
    expect(document.activeElement).toBe(one('[role="search"] input'));
    canvas().focus();
    await key('f', { ctrlKey: true });
    await flush();
    expect(document.activeElement).toBe(one('[role="search"] input'));
    await write('email');
    expect(count()).toBe('1 of 3');
    expect(said()).toContain('Send an email');
    await key('Enter');
    expect(count()).toBe('2 of 3');
    expect(onScreen(2050, 20)[0]).toBeLessThan(canvas().clientWidth);
    await key('Enter');
    expect(one('[aria-current="page"]').textContent).toBe('Page 2');
    await key('Enter');
    expect(count()).toBe('1 of 3');
    await key('Enter', { shiftKey: true });
    expect(count()).toBe('3 of 3');
    await key('Enter', { isComposing: true });
    expect(count()).toBe('3 of 3');
    await key('Escape');
    expect(all('[role="search"]')).toEqual([]);
    expect(document.activeElement).toBe(canvas());
  });
  test('Enter right after a letter goes on in the new list, before the next frame', async () => {
    await open({ diagram: two });
    canvas().focus();
    await key('f', { ctrlKey: true });
    await flush();
    const field = one('[role="search"] input');
    if (!(field instanceof HTMLInputElement)) throw new TypeError('no field');
    field.value = 'email';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    // oxlint-disable-next-line no-await-in-loop -- one step at a time, until it is drawn
    for (let i = 0; i < 20 && count() === ''; i += 1) await Promise.resolve();
    expect(count()).toBe('1 of 3');
    await key('Enter');
    expect(count()).toBe('2 of 3');
  });
  test('says when there is none, and its buttons go both ways', async () => {
    await open({ diagram: two });
    await click('Find a text');
    await write('nowhere');
    expect(count()).toBe('Nothing found');
    expect(one('[aria-label="Next"]')).toHaveProperty('disabled', true);
    await write('email');
    await click('Next');
    expect(count()).toBe('2 of 3');
    await click('Previous');
    expect(count()).toBe('1 of 3');
    await click('Close the search');
    expect(all('[role="search"]')).toEqual([]);
  });
});

describe('the overview', () => {
  const map = (): HTMLElement => {
    const place = one('[data-part="sight"]').closest('div');
    if (place === null) throw new TypeError('no picture');
    return place;
  };
  const boxOf = (): string[] =>
    [...map().querySelectorAll('svg[viewBox]')].map((svg) => svg.getAttribute('viewBox') ?? '');
  const send = (name: string, clientX: number, clientY: number): void => {
    map().dispatchEvent(
      new PointerEvent(name, {
        clientX,
        clientY,
        pointerId: 1,
        button: 0,
        bubbles: true,
        cancelable: true,
      }),
    );
  };
  test('shows the page, and a press in it moves the sight there', async () => {
    await open({ diagram: two });
    await click('Overview');
    // An effect after the press makes the picture, and a frame after that draws it
    await waitFor(() => all('[data-part="sight"]').length > 0);
    expect(map().querySelectorAll('[data-thing]')).toHaveLength(3);
    map().setPointerCapture = () => {};
    const middle = (): number => {
      const sight = one('[data-part="sight"]');
      return Number(sight.getAttribute('x')) + Number(sight.getAttribute('width')) / 2;
    };
    const isAt = (place: number) => (): boolean => Math.abs(middle() - place) < 0.5;
    const [left = 0, , wide = 0, high = 0] = (boxOf()[0] ?? '').split(' ').map(Number);
    map().getBoundingClientRect = () => new DOMRect(0, 0, 200, (200 * high) / wide);
    send('pointerdown', 150, 50);
    await waitFor(isAt(left + wide * 0.75));
    send('pointermove', 100, 50);
    await waitFor(isAt(left + wide / 2));
    send('pointerup', 100, 50);
    send('pointermove', 0, 50);
    await flush();
    expect(middle()).toBeCloseTo(left + wide / 2, 0);
    // At rest both pictures show the same part again, now with the sight in it
    const before = boxOf()[0];
    send('pointerdown', 400, 50);
    send('pointerup', 400, 50);
    await waitFor(() => new Set(boxOf()).size === 1 && boxOf()[0] !== before);
    await click('Overview');
    await waitFor(() => all('[data-part="sight"]').length === 0);
  });
});
