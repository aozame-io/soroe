/** The viewport's size changed by hand: the fields, the handles, the ratio, and what the global gets. */
import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import { deliver, flush, openList, pick, setupDom, toolSelectOf } from './dom';
import { $, $$, bootManager, entry, key, managerConfigScript, type Boot } from './managerBoot';

setupDom(managerConfigScript());

let booted: Boot;
const viewport = (): unknown => booted.api.getGlobals()['viewport'];
const size = (): string => `${$('.soroe-iframe').style.width} ${$('.soroe-iframe').style.height}`;
const field = (name: string): HTMLInputElement => {
  const el = $(`input[aria-label="Viewport ${name}"]`);
  if (!(el instanceof HTMLInputElement)) throw new Error('not a field');
  return el;
};
const handle = (name: string): HTMLElement => $(`[aria-label="Viewport ${name} handle"]`);
const button = (title: string): HTMLElement => $(`[aria-label="Viewport size"] [title="${title}"]`);
const type = (name: string, text: string, commit = 'Enter'): void => {
  field(name).value = text;
  field(name).dispatchEvent(new Event('input', { bubbles: true }));
  key(commit, {}, field(name));
};
const pointer = (el: HTMLElement, kind: string, x: number, y: number, btn = 0): void => {
  el.dispatchEvent(
    new PointerEvent(kind, {
      pointerId: 1,
      clientX: x,
      clientY: y,
      button: btn,
      bubbles: true,
      cancelable: true,
    }),
  );
};
const at = (left: number, top: number, width: number, height: number) => () =>
  new DOMRect(left, top, width, height);

beforeAll(async () => {
  Element.prototype.setPointerCapture = () => undefined;
  booted = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary'), entry('Button', 'Second')],
  });
});

beforeEach(() => {
  pick(toolSelectOf('Viewport'), '');
  pick(toolSelectOf('Viewport'), 'iphone17');
});

describe('viewport size', () => {
  test('the menu has the devices under headings, with their sizes', () => {
    const texts = openList(toolSelectOf('Viewport')).map((o) => o.textContent);
    toolSelectOf('Viewport').click();
    expect(texts).toContain('iPhone 17 402×874');
    expect(texts).toContain('MacBook Air 13-inch 1470×956');
    expect(size()).toBe('402px 874px');
  });

  test('typed numbers count on Enter and on leaving, and arrows step', () => {
    type('width', '500');
    expect(viewport()).toEqual({ value: '500-874', isRotated: false });
    expect(toolSelectOf('Viewport').textContent).toBe('Custom size');
    field('height').value = '600';
    field('height').dispatchEvent(new Event('input', { bubbles: true }));
    expect(size()).toBe('500px 874px');
    field('height').dispatchEvent(new Event('blur'));
    expect(size()).toBe('500px 600px');
    key('ArrowUp', {}, field('width'));
    key('ArrowDown', { shiftKey: true }, field('height'));
    expect(size()).toBe('501px 590px');
    type('width', '3');
    expect(size()).toBe('40px 590px');
    type('width', '99999');
    expect(size()).toBe('9999px 590px');
  });

  test('text that is no number, and Escape, change nothing', async () => {
    type('width', 'wide');
    expect(size()).toBe('402px 874px');
    type('width', '700', 'Escape');
    await flush();
    expect(field('width').value).toBe('402');
    field('width').dispatchEvent(new Event('blur'));
    key('a', {}, field('width'));
    expect(size()).toBe('402px 874px');
  });

  test('goes back to the device it started from', () => {
    type('width', '500');
    button('Back to iPhone 17').click();
    expect(viewport()).toEqual({ value: 'iphone17', isRotated: false });
    expect(() => button('Back to iPhone 17')).toThrow();
  });

  test('a rotated viewport keeps the sides as they are on screen', () => {
    button('Rotate viewport').click();
    expect(size()).toBe('874px 402px');
    type('width', '900');
    expect(size()).toBe('900px 402px');
    expect(viewport()).toEqual({ value: '402-900', isRotated: true });
  });

  test('the edges take the arrow keys', () => {
    key('ArrowRight', {}, handle('width'));
    key('ArrowUp', { shiftKey: true }, handle('height'));
    key('ArrowUp', {}, handle('width'));
    key('ArrowRight', { ctrlKey: true }, handle('width'));
    expect(size()).toBe('412px 824px');
    expect(handle('width').getAttribute('aria-valuenow')).toBe('412');
    expect(handle('width').getAttribute('aria-valuetext')).toBe('412 × 824');
  });

  test('a kept ratio moves the other side, turns with the preview, and ends with another device', () => {
    pick(toolSelectOf('Aspect ratio'), '16:9');
    expect(size()).toBe('402px 226px');
    type('height', '450');
    expect(size()).toBe('800px 450px');
    button('Rotate viewport').click();
    expect(toolSelectOf('Aspect ratio').textContent).toBe('9:16');
    type('width', '90');
    expect(size()).toBe('90px 160px');
    pick(toolSelectOf('Aspect ratio'), '');
    type('width', '100');
    expect(size()).toBe('100px 160px');
    pick(toolSelectOf('Aspect ratio'), 'keep');
    type('width', '200');
    expect(size()).toBe('200px 320px');
    pick(toolSelectOf('Viewport'), 'pixel9');
    expect(toolSelectOf('Aspect ratio').textContent).toBe('Aspect ratio');
  });

  test('dragging follows the pointer, from the middle while it fits', () => {
    const canvas = $('.soroe-canvas');
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 1000 });
    canvas.getBoundingClientRect = at(0, 0, 1000, 800);
    $('.soroe-frame-wrap').getBoundingClientRect = at(299, 16, 402, 874);
    const edge = handle('width');
    pointer(edge, 'pointerdown', 705, 100, 2);
    pointer(edge, 'pointermove', 805, 100);
    expect(size()).toBe('402px 874px');
    pointer(edge, 'pointerdown', 705, 100);
    pointer(edge, 'pointermove', 755, 300);
    expect(size()).toBe('502px 874px');
    expect(viewport()).toEqual({ value: 'iphone17', isRotated: false }); // until it is let go
    pointer(edge, 'pointerup', 755, 300);
    expect(viewport()).toEqual({ value: '502-874', isRotated: false });
    pointer(edge, 'pointermove', 900, 300);
    expect(size()).toBe('502px 874px');

    const corner = $('.soroe-handle-corner');
    pointer(corner, 'pointerdown', 701, 890);
    pointer(corner, 'pointermove', 651, 590);
    pointer(corner, 'pointerup', 651, 590);
    expect(size()).toBe('302px 574px');
  });

  test("a custom size starts from the canvas's own, and a story can fix the viewport", () => {
    pick(toolSelectOf('Viewport'), '');
    expect($$('[aria-label="Viewport size"] input')).toHaveLength(0);
    pick(toolSelectOf('Viewport'), 'free');
    expect(size()).toMatch(/^\d+px \d+px$/u);
    deliver(
      {
        type: 'storyPrepared',
        id: 'button--primary',
        args: {},
        initialArgs: {},
        argTypes: {},
        parameters: {},
        storyGlobals: { viewport: 'tablet' },
      },
      booted.preview.win,
    );
    expect(size()).toBe('834px 1112px');
    expect(field('width').disabled).toBe(true);
    expect($$('.soroe-viewport-handles > *')).toHaveLength(0);
  });
});
