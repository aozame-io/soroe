/** Where a menu that floats goes: beside its button, inside the window, and with it when the page scrolls. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();
const { h, menuBody } = await import('#ui');
const { holdMenu } = await import('#ui/keys');

afterEach(() => document.body.replaceChildren());

describe('a menu that floats, so that nothing around it clips it', () => {
  /** A menu of 200 × 100 px in a window of 1024 × 768, with its button (30 × 28) at the given place. */
  function floating(x: number, y: number, align: 'start' | 'end', dir = 'ltr') {
    const summary = h('summary', null, 'Actions');
    const body = menuBody({ role: 'menu' }, h('button', { role: 'menuitem' }, 'Copy'));
    const details = h('details', null, summary, body);
    const box = h('div', { style: `direction: ${dir}` }, details);
    document.body.append(box);
    let top = y;
    summary.getBoundingClientRect = () => new DOMRect(x, top, 30, 28);
    body.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
    const stop = holdMenu(details, align);
    const open = (): void => {
      details.open = true;
      details.dispatchEvent(new Event('toggle'));
    };
    return {
      open,
      stop,
      box,
      body,
      place: () => [body.style.left, body.style.top],
      scrollTo: (to: number, target: Element = box) => {
        top = to;
        target.dispatchEvent(new Event('scroll'));
      },
    };
  }

  test.each([
    ['start', 'ltr', '300px'],
    ['end', 'ltr', '130px'],
    ['start', 'rtl', '130px'],
    ['end', 'rtl', '300px'],
  ] as const)('begins at the %s of its button, in %s', (align, dir, left) => {
    const { open, place, body } = floating(300, 100, align, dir);
    open();
    expect(place()).toEqual([left, '132px']);
    expect(body.style.position).toBe('fixed');
  });

  test('goes above where there is no room below, and only when there is room above', () => {
    const top = (y: number): string | undefined => {
      const { open, place } = floating(300, y, 'start');
      open();
      return place()[1];
    };
    expect(top(628)).toBe('660px'); // the last that fits, 8 px from the edge
    expect(top(629)).toBe('525px'); // and one that would lie on its button
  });

  test('stays below, over its button, when it fits on neither side', () => {
    const { open, place, body } = floating(300, 300, 'start');
    body.getBoundingClientRect = () => new DOMRect(0, 0, 200, 700);
    open();
    expect(place()).toEqual(['300px', '60px']);
  });

  test('stays inside the window at either side', () => {
    const left = floating(2, 100, 'end');
    left.open();
    expect(left.place()[0]).toBe('8px');
    const right = floating(990, 100, 'start');
    right.open();
    expect(right.place()[0]).toBe('816px');
  });

  test('goes with its button when what is around it scrolls, but not for its own list', () => {
    const { open, place, scrollTo, body, stop } = floating(300, 200, 'start');
    scrollTo(190);
    expect(place()).toEqual(['', '']); // closed: there is nothing to place
    open();
    scrollTo(150);
    expect(place()[1]).toBe('182px');
    scrollTo(100, body);
    expect(place()[1]).toBe('182px');
    stop();
    scrollTo(50);
    expect(place()[1]).toBe('182px');
  });
});
