/** The small window that keeps something playing in a corner, and its place on a page. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { MiniWindowState } from '../../../packages/ui/jsx/lib/miniWindow';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { cornerAt, nextCorner } = await import('../../../packages/ui/jsx/lib/miniWindow');
const { jsx, useState } = await import('#preact');

/** Stands in for the browser telling how much of a slot is on the screen. */
type Told = (entries: readonly object[]) => void;
const seen: { told: Told | undefined; stopped: number } = { told: undefined, stopped: 0 };
function tell(ratio: number, tall = false): void {
  seen.told?.([
    {
      intersectionRatio: ratio,
      rootBounds: { height: 600 },
      intersectionRect: { height: tall ? 400 : 100, width: 300 },
    },
  ]);
}
class FakeIntersectionObserver {
  constructor(told: Told) {
    seen.told = told;
  }
  observe(): void {}
  disconnect(): void {
    seen.stopped += 1;
  }
}
const supports = { anchors: false };

beforeEach(() => {
  Object.assign(globalThis, { IntersectionObserver: FakeIntersectionObserver });
  supports.anchors = false;
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: { supports: (): boolean => supports.anchors },
  });
  seen.stopped = 0;
});
afterEach(clear);

type Page = { slot?: boolean; onReturn?: () => void; onClose?: () => void };

function setup(page: Page): { mini: () => MiniWindowState; start: () => void } {
  let mini: MiniWindowState | undefined;
  function Watch() {
    mini = ui.useMiniWindow();
    return page.slot === true
      ? jsx(ui.MiniWindowSlot, { name: 'talk', className: 'mine', children: 'Play' })
      : null;
  }
  draw(ui.MiniWindowHost, { children: jsx(Watch, {}) });
  const get = (): MiniWindowState => {
    if (mini === undefined) throw new Error('not drawn');
    return mini;
  };
  return {
    mini: get,
    start: () =>
      get().show({
        name: 'talk',
        title: 'Harbor talk',
        content: jsx('p', { children: 'Playing' }),
        ratio: '16 / 9',
        onReturn: page.onReturn,
        onClose: page.onClose,
      }),
  };
}
const box = (): HTMLElement => named('Harbor talk');
const press = (name: string): void => named(name).click();

describe('corners', () => {
  test('go around, and the nearest one is by the halves of the window', () => {
    expect([
      nextCorner('bottom-end'),
      nextCorner('bottom-start'),
      nextCorner('top-start'),
      nextCorner('top-end'),
    ]).toEqual(['bottom-start', 'top-start', 'top-end', 'bottom-end']);
    const size = { width: 800, height: 600 };
    expect([
      cornerAt({ x: 100, y: 100 }, size, false),
      cornerAt({ x: 700, y: 100 }, size, false),
      cornerAt({ x: 100, y: 500 }, size, false),
      cornerAt({ x: 700, y: 500 }, size, false),
      cornerAt({ x: 100, y: 500 }, size, true),
      cornerAt({ x: 700, y: 100 }, size, true),
    ]).toEqual(['top-start', 'top-end', 'bottom-start', 'bottom-end', 'bottom-end', 'top-start']);
  });
});

describe('a mini window', () => {
  test('needs its host', () => {
    function Page() {
      ui.useMiniWindow();
      return null;
    }
    expect(() => draw(Page, {})).toThrow('<MiniWindowHost>');
  });
  test('a slot shows its own content until something is shown, then the way to it', async () => {
    const { mini, start } = setup({ slot: true });
    const slot = one('.soroe-slot');
    expect([slot.className, slot.textContent, slot.style.aspectRatio]).toEqual([
      'soroe-slot mine',
      'Play',
      '16 / 9',
    ]);
    expect([mini().shown, mini().docked, all('section').length]).toEqual([undefined, false, 0]);
    start();
    await flush(120);
    expect([mini().shown?.title, mini().docked]).toEqual(['Harbor talk', false]);
    expect([box().tagName, box().tabIndex, box().className]).toEqual([
      'SECTION',
      -1,
      'soroe-window is-over',
    ]);
    expect(one('.soroe-bar').hidden).toBe(true);
    expect(one('.soroe-content').textContent).toBe('Playing');
    const jump = one('.soroe-jump');
    expect([jump.textContent, jump.className]).toEqual(['Go to Harbor talk', 'soroe-jump']);
    jump.click();
    expect(document.activeElement).toBe(box());
  });
  test('sits over its slot, and follows it where the browser does not', async () => {
    const { start } = setup({ slot: true });
    const slot = one('.soroe-slot');
    let top = 40;
    slot.getBoundingClientRect = (): DOMRect => new DOMRect(10, top, 300, 200);
    start();
    await flush(120);
    const { style } = box();
    expect([style.top, style.left, style.width, style.height]).toEqual([
      '40px',
      '10px',
      '300px',
      '200px',
    ]);
    top = -20;
    document.dispatchEvent(new Event('scroll'));
    globalThis.dispatchEvent(new Event('resize'));
    await flush(40);
    expect(style.top).toBe('-20px');
    tell(0.1);
    await flush(120);
    expect([style.top, style.width, box().className]).toEqual([
      '',
      '',
      'soroe-window is-docked is-bottom-end',
    ]);
  });
  test('with anchor positioning the browser keeps it there', async () => {
    supports.anchors = true;
    const { start } = setup({ slot: true });
    start();
    await flush(120);
    expect(box().className).toBe('soroe-window is-over is-anchored');
    expect(one('.soroe-slot').className).toBe('soroe-slot is-anchor mine');
    one('.soroe-slot').getBoundingClientRect = (): DOMRect => new DOMRect(10, 40, 300, 200);
    document.dispatchEvent(new Event('scroll'));
    await flush(120);
    expect(box().style.top).toBe('');
  });
  test('goes to the corner when less than half of the slot shows, and comes back', async () => {
    const { mini, start } = setup({ slot: true });
    start();
    await flush(120);
    tell(0.4);
    await flush(120);
    expect([mini().docked, one('.soroe-bar').hidden]).toEqual([true, false]);
    expect(one('.soroe-content').style.aspectRatio).toBe('16 / 9');
    expect([one('.soroe-jump').textContent, one('.soroe-jump').className]).toEqual([
      'Harbor talk is in the small window',
      'soroe-jump is-shown',
    ]);
    // A slot taller than the screen: filling half of the screen is enough
    tell(0.3, true);
    await flush(120);
    expect(mini().docked).toBe(false);
    tell(0.3);
    await flush(120);
    const scroll = mock();
    one('.soroe-slot').scrollIntoView = (how): void => {
      scroll(how);
    };
    press('Back to its place');
    expect(scroll).toHaveBeenCalledWith({ block: 'center' });
    expect(document.activeElement).toBe(box());
    tell(0.9);
    await flush(120);
    expect([mini().docked, one('.soroe-content').style.aspectRatio]).toEqual([false, '']);
  });
  test('without a slot it is in the corner, and goes back by what the app says', async () => {
    const onReturn = mock((): void => {});
    const onClose = mock((): void => {});
    const { mini, start } = setup({ onReturn, onClose });
    start();
    await flush(120);
    expect([mini().docked, box().className]).toEqual([
      true,
      'soroe-window is-docked is-bottom-end',
    ]);
    press('Back to its place');
    expect(onReturn).toHaveBeenCalledTimes(1);
    press('Move to another corner');
    press('Larger');
    await flush(120);
    expect(box().className).toBe('soroe-window is-docked is-bottom-start is-large');
    press('Smaller');
    await flush(120);
    expect(box().className).toBe('soroe-window is-docked is-bottom-start');
    press('Close');
    await flush(120);
    expect([onClose.mock.calls.length, mini().shown, all('section').length]).toEqual([
      1,
      undefined,
      0,
    ]);
  });
  test('has no way back when there is neither a slot nor a page to go to', async () => {
    const { mini, start } = setup({});
    start();
    await flush(120);
    expect(all('[aria-label="Back to its place"]').length).toBe(0);
    mini().close();
    await flush(120);
    expect(all('section').length).toBe(0);
  });
  test('is dragged by its bar to the nearest corner, not by its buttons', async () => {
    const { start } = setup({});
    start();
    await flush(120);
    const bar = one('.soroe-bar');
    let at = new DOMRect(500, 400, 200, 150);
    box().getBoundingClientRect = (): DOMRect => at;
    box().setPointerCapture = (): void => {};
    const pointer = (type: string, clientX: number, clientY: number, on: Element = bar): void => {
      on.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY }));
    };
    pointer('pointerdown', 600, 410, named('Close'));
    pointer('pointermove', 100, 100);
    expect(box().style.translate).toBe('');
    pointer('pointerdown', 600, 410);
    pointer('pointermove', 100, 60);
    expect(box().style.translate).toBe('-500px -350px');
    at = new DOMRect(0, 50, 200, 150);
    pointer('pointerup', 100, 60);
    await flush(120);
    expect([box().style.translate, box().className]).toEqual([
      '',
      'soroe-window is-docked is-top-start',
    ]);
    pointer('pointermove', 900, 900);
    expect(box().style.translate).toBe('');
    // A drag the browser takes away leaves it where it was
    pointer('pointerdown', 100, 60);
    pointer('pointermove', 900, 900);
    pointer('pointercancel', 900, 900);
    await flush(120);
    expect(box().className).toBe('soroe-window is-docked is-top-start');
  });
  test('a slot that leaves the page lets the content go on in the corner', async () => {
    const page: { mini?: MiniWindowState; leave?: () => void } = {};
    function Pages() {
      const [on, setOn] = useState(true);
      Object.assign(page, { mini: ui.useMiniWindow(), leave: () => setOn(false) });
      return on ? jsx(ui.MiniWindowSlot, { name: 'talk' }) : null;
    }
    draw(ui.MiniWindowHost, { corner: 'top-end' as const, children: jsx(Pages, {}) });
    page.mini?.show({
      name: 'talk',
      title: 'Harbor talk',
      content: jsx('p', { children: 'Playing' }),
    });
    await flush(120);
    const playing = one('.soroe-content p');
    expect(page.mini?.docked).toBe(false);
    page.leave?.();
    // Drawn first and told after: on a busy computer the second one takes longer than any fixed wait
    await waitFor(() => page.mini?.docked === true);
    expect([page.mini?.docked, box().className]).toEqual([
      true,
      'soroe-window is-docked is-top-end',
    ]);
    expect(one('.soroe-content p')).toBe(playing);
    expect(seen.stopped).toBeGreaterThan(0);
  });
});
