/** What the pointer, the keyboard and the fingers do on the map. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import type { WorldMapProps } from '../src/index';

setupDom();
const maps = await import('../src/index');

afterEach(clear);

const USERS = [
  { country: 'JP', users: 12_900 },
  { country: 'FR', users: 7400 },
  { country: 'DE', users: 9600 },
];
const base = { label: 'Users', data: USERS, value: 'users', locale: 'en' };
const show = (props: WorldMapProps): void => draw(maps.WorldMap, props);

const shape = (id: string): HTMLElement => one(`path[data-id="${id}"][role]`);
const svg = (): HTMLElement => one('svg[data-plot]');
const box = (): number[] => (svg().getAttribute('viewBox') ?? '').split(' ').map(Number);
const tip = (): string[] => all('.soroe-tip > div').map((el) => el.textContent);
/**
 * Waits until what is expected is there: a redraw takes longer when other tests run beside this one.
 * `flush` comes first, so that what is expected to stay away has had the time to come.
 */
async function soon(expected: () => void): Promise<void> {
  await waitFor(() => {
    try {
      expected();
      return true;
    } catch {
      return false;
    }
  }, 2000).catch(() => undefined);
  expected();
}
const focused = (): string | undefined =>
  document.activeElement instanceof HTMLElement || document.activeElement instanceof SVGElement
    ? document.activeElement.dataset['id']
    : undefined;
const ready = (): Promise<void> => waitFor(() => all('path[tabindex="0"]').length > 0);
const key = (
  on: Element,
  name: string,
  more: KeyboardEventInit & { timeStamp?: number } = {},
): boolean =>
  on.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }),
  );
const pointer = (on: EventTarget, type: string, more: PointerEventInit = {}): boolean =>
  on.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 0, clientY: 0, ...more }));

/** A turn of the wheel. happy-dom takes neither the held keys nor the place from the second argument. */
function wheel({ ctrlKey = false, metaKey = false, ...more }: WheelEventInit): Event {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...more });
  Object.defineProperty(event, 'clientX', { value: more.clientX ?? 0 });
  Object.defineProperty(event, 'clientY', { value: more.clientY ?? 0 });
  Object.defineProperty(event, 'ctrlKey', { value: ctrlKey });
  Object.defineProperty(event, 'metaKey', { value: metaKey });
  return event;
}

/** A touch event with fingers at these places: happy-dom has no `Touch` to make one from. */
function touch(type: string, ...fingers: [number, number][]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = fingers.map(([clientX, clientY]) => ({ clientX, clientY }));
  Object.defineProperty(event, 'touches', { value: touches });
  return event;
}

describe('pointing at a country', () => {
  test('shows its name and number beside the pointer, until the pointer leaves or Escape is pressed', async () => {
    show(base);
    await ready();
    expect(all('.soroe-tip')).toHaveLength(0);
    pointer(shape('JP'), 'pointermove', { clientX: 5, clientY: 5 });
    await flush();
    await soon(() => expect(tip()).toEqual(['Japan', '12,900']));
    // The plot has no size here: every place is past its middle, so the tip is before the pointer
    expect(one('.soroe-tip').className).toBe('soroe-tip is-end is-above');
    expect(one('.soroe-ring').className).toBe('soroe-ring is-current');
    expect(one('.soroe-ring').getAttribute('d')).toBe(shape('JP').getAttribute('d'));
    key(document.body, 'Escape');
    await flush();
    await soon(() => expect(all('.soroe-tip')).toHaveLength(0));
    // It stays away while the pointer is on the same country, and comes back on the next
    pointer(shape('JP'), 'pointermove');
    await flush();
    await soon(() => expect(all('.soroe-tip')).toHaveLength(0));
    pointer(shape('GL'), 'pointermove');
    await flush();
    await soon(() => expect(tip()).toEqual(['Greenland', 'No data']));
    pointer(svg(), 'pointermove');
    await flush();
    await soon(() => expect(all('.soroe-tip')).toHaveLength(0));
    pointer(shape('FR'), 'pointermove');
    pointer(one('figure'), 'pointerleave');
    await flush();
    await soon(() => expect(all('.soroe-tip')).toHaveLength(0));
    // A finger does not hover
    pointer(shape('FR'), 'pointermove', { pointerType: 'touch' });
    await flush();
    await soon(() => expect(all('.soroe-tip')).toHaveLength(0));
  });
});

describe('the keyboard', () => {
  test('the arrow keys go from country to country, and a letter to the next name', async () => {
    show(base);
    await ready();
    expect(all('path[tabindex="0"]').map((el) => el.dataset['id'])).toEqual(['DE']);
    shape('DE').focus();
    await flush();
    await soon(() => expect(tip()).toEqual(['Germany', '9,600']));
    expect(key(shape('DE'), 'ArrowRight')).toBe(false);
    await flush();
    expect(focused()).toBe('CZ');
    // The stop of the Tab key moves with the focus
    await soon(() =>
      expect(all('path[tabindex="0"]').map((el) => el.dataset['id'])).toEqual(['CZ']),
    );
    expect(tip()[0]).toBe('Czechia');
    key(shape('CZ'), 'j');
    await flush();
    await soon(() => expect(focused()).toBe('JE'));
    key(shape('JE'), 'a', { timeStamp: 100 });
    await flush();
    // A "j" is the next name with a J (Jersey); "ja", typed quickly, is Jamaica
    await soon(() => expect(focused()).toBe('JM'));
    key(shape('JM'), 'z');
    key(shape('JM'), 'Tab');
    key(shape('JM'), 'j', { ctrlKey: true });
    key(svg(), 'ArrowLeft');
    await flush();
    await soon(() => expect(focused()).toBe('JM'));
    key(shape('JM'), 'Escape');
    await flush();
    await soon(() => expect(all('.soroe-tip')).toHaveLength(0));
    shape('JM').blur();
    await flush();
    await soon(() => expect(all('.soroe-ring')).toHaveLength(0));
  });

  test('the tip is where the last of the pointer and the focus went', async () => {
    show(base);
    await ready();
    shape('DE').focus();
    await soon(() => expect(tip()[0]).toBe('Germany'));
    pointer(shape('JP'), 'pointermove');
    await soon(() => expect(tip()[0]).toBe('Japan'));
    shape('FR').focus();
    await soon(() => expect(tip()[0]).toBe('France'));
  });

  test('Enter and Space choose the country in focus', async () => {
    const chosen: string[] = [];
    show({ ...base, onSelect: (id) => void chosen.push(id) });
    await ready();
    expect(key(shape('FR'), 'Enter')).toBe(false);
    key(shape('JP'), ' ');
    // At the edge of the map an arrow stays where it is
    key(shape('AQ'), 'ArrowDown');
    expect(chosen).toEqual(['FR', 'JP']);
    await flush();
    await soon(() =>
      expect(all('path[tabindex="0"]').map((el) => el.dataset['id'])).toEqual(['JP']),
    );
  });
});

describe('zooming', () => {
  test('the buttons and the keys zoom around the middle, and "Show all" goes back', async () => {
    show({ ...base, zoom: true, projection: 'equirectangular' });
    await ready();
    expect(one('.soroe-plot').className).toBe('soroe-plot is-zoomable');
    expect(all('button').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Zoom in',
      'Zoom out',
    ]);
    one('button[data-zoom="in"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush();
    await soon(() => expect(box()).toEqual([-2812.5, -1406.3, 5625, 2812.5]));
    expect(one('.soroe-plot').className).toBe('soroe-plot is-zoomable is-zoomed');
    expect(all('button').map((el) => el.getAttribute('aria-label'))).toContain('Show all');
    key(shape('JP'), '-');
    await flush();
    await soon(() => expect(box()).toEqual([-4500, -2250, 9000, 4500]));
    Array.from({ length: 8 }).forEach(() => {
      key(shape('JP'), '+');
    });
    await flush();
    // No closer than eight times
    await soon(() => expect(box()[2]).toBe(1125));
    key(shape('JP'), '0');
    await flush();
    await soon(() => expect(box()[2]).toBe(9000));
    key(shape('JP'), '=');
    await flush();
    one('button[data-zoom="all"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush();
    await soon(() => expect(box()[2]).toBe(9000));
    // The focus of the keyboard brings its country into the view
    key(shape('JP'), '+');
    key(shape('JP'), '+');
    await flush();
    shape('NZ').focus();
    await flush();
    const [x = 0, y = 0, width = 0, height = 0] = box();
    expect(x + width).toBeGreaterThan(4200);
    expect(y + height).toBeGreaterThan(1000);
  });

  test('without `zoom` there are no buttons, and the keys and the wheel do nothing', async () => {
    show(base);
    await ready();
    expect(all('button')).toHaveLength(0);
    key(shape('JP'), '+');
    svg().dispatchEvent(wheel({ deltaY: -100, ctrlKey: true }));
    await flush();
    await soon(() => expect(box()[2]).toBe(9000));
  });

  test('the wheel zooms with Ctrl, a drag moves, and the click after a drag chooses nothing', async () => {
    const chosen: string[] = [];
    show({
      ...base,
      zoom: true,
      maxZoom: 4,
      projection: 'equirectangular',
      onSelect: (id) => {
        chosen.push(id);
      },
    });
    await ready();
    const turn = (more: WheelEventInit): boolean => svg().dispatchEvent(wheel(more));
    // Without Ctrl the page scrolls
    expect(turn({ deltaY: -100 })).toBe(true);
    expect(turn({ deltaY: -100, ctrlKey: true })).toBe(false);
    turn({ deltaY: -1000, metaKey: true });
    await flush();
    await soon(() => expect(box()[2]).toBe(2250));
    const before = box();
    pointer(svg(), 'pointerdown', { button: 2 });
    pointer(globalThis, 'pointermove', { clientX: 50 });
    pointer(svg(), 'pointerdown', { pointerType: 'touch' });
    pointer(globalThis, 'pointermove', { clientX: 50 });
    await flush();
    await soon(() => expect(box()).toEqual(before));
    // The plot is one pixel wide here, so a pixel is the width of the view
    pointer(svg(), 'pointerdown');
    pointer(globalThis, 'pointermove', { clientX: -0.5, clientY: -0.2 });
    pointer(globalThis, 'pointerup');
    pointer(globalThis, 'pointermove', { clientX: -5 });
    await flush();
    await soon(() => expect(box()[0]).toBe((before[0] ?? 0) + 1125));
    expect(box()[1]).toBeGreaterThan(before[1] ?? 0);
    shape('JP').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chosen).toEqual(['JP']);
    pointer(svg(), 'pointerdown');
    pointer(globalThis, 'pointermove', { clientX: 10 });
    pointer(globalThis, 'pointercancel');
    shape('FR').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chosen).toEqual(['JP']);
  });

  test('two fingers zoom and move; one finger moves only once the map is zoomed in', async () => {
    show({ ...base, zoom: true, projection: 'equirectangular' });
    await ready();
    const send = (event: Event): boolean => svg().dispatchEvent(event);
    send(touch('touchstart', [0, 0]));
    // On the whole map one finger is the page's
    expect(send(touch('touchmove', [0.1, 0]))).toBe(true);
    send(touch('touchend'));
    send(touch('touchmove', [0.2, 0]));
    send(touch('touchstart', [0, 0], [0.5, 0]));
    expect(send(touch('touchmove', [0, 0], [1, 0]))).toBe(false);
    await flush();
    await soon(() => expect(box()[2]).toBe(4500));
    send(touch('touchend', [0, 0]));
    const [x = 0] = box();
    expect(send(touch('touchmove', [-0.25, 0]))).toBe(false);
    send(touch('touchcancel'));
    await flush();
    await soon(() => expect(box()[0]).toBe(x + 1125));
    // Fingers on the same spot are no pinch
    send(touch('touchstart', [0, 0], [0, 0]));
    send(touch('touchmove', [0, 0], [0, 0]));
    send(touch('touchmove'));
    await flush();
    await soon(() => expect(box()[2]).toBe(4500));
  });
});
