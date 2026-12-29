/** The viewport's size changed by hand: the fields, the handles, the ratio, and what the global gets. */
import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import { deliver, flush, openList, pick, setupDom, toolSelectOf } from '../../dom';
import { $, $$, bootManager, entry, key, managerConfigScript, type Boot } from '../../managerBoot';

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

describe('device frame', () => {
  const art = (): SVGElement | null => document.querySelector<SVGElement>('[data-device]');
  const toggle = (): void => button('Device frame').click();

  test('is off until asked for, follows the viewport, and is kept for the next visit', async () => {
    expect(art()).toBeNull();
    toggle();
    await flush();
    expect(button('Device frame').getAttribute('aria-pressed')).toBe('true');
    expect(art()?.dataset['device']).toBe('island');
    // The story keeps its size, and the global says nothing about the frame
    expect(size()).toBe('402px 874px');
    expect(viewport()).toEqual({ value: 'iphone17', isRotated: false });
    (
      [
        ['iphone14', 'notch'],
        ['iphoneSE3', 'home'],
        ['pixel10', 'punch'],
        ['ipadpro11m4', 'tablet'],
        ['macbookair13', 'laptop'],
        ['monitorfhd', 'monitor'],
      ] as const
    ).forEach(([id, kind]) => {
      pick(toolSelectOf('Viewport'), id);
      expect(art()?.dataset['device']).toBe(kind);
      button('Rotate viewport').click();
      expect(art()).not.toBeNull();
    });
    pick(toolSelectOf('Viewport'), '');
    expect(art()).toBeNull();
    pick(toolSelectOf('Viewport'), 'iphone17');
    expect(art()).not.toBeNull();
    toggle();
    expect(art()).toBeNull();
  });
});

describe('device angle', () => {
  const turned = (): string => $('.soroe-turn-box').style.transform;
  const pad = (): HTMLElement => $('.soroe-turn-pad');
  const said = (): string | null => pad().getAttribute('aria-valuetext');

  test('a drag, the keys and the menu turn the device; the front has no transform', async () => {
    expect(document.querySelector('[title="Turn the device by dragging"]')).toBeNull();
    button('Device frame').click();
    button('Turn the device by dragging').click();
    expect(turned()).toBe('');
    pointer(pad(), 'pointerdown', 100, 100, 2);
    pointer(pad(), 'pointermove', 200, 100);
    expect(turned()).toBe('');
    pointer(pad(), 'pointerdown', 100, 100);
    pointer(pad(), 'pointermove', 200, 50);
    pointer(pad(), 'pointerup', 200, 50);
    pointer(pad(), 'pointermove', 300, 300);
    expect(turned()).toContain('rotateX(20deg) rotateY(40deg)');
    expect(said()).toBe('Turned 40°, tipped 20°');
    // The story keeps its size, and the global knows nothing of it
    expect(size()).toBe('402px 874px');
    expect(viewport()).toEqual({ value: 'iphone17', isRotated: false });

    key('ArrowLeft', { shiftKey: true }, pad());
    key('ArrowRight', {}, pad());
    key('ArrowUp', {}, pad());
    key('ArrowDown', { shiftKey: true }, pad());
    key('ArrowDown', { ctrlKey: true }, pad());
    key('a', {}, pad());
    expect(said()).toBe('Turned 30°, tipped 10°');
    key('Home', {}, pad());
    expect(turned()).toBe('');

    pick(toolSelectOf('Angle'), 'left');
    expect(turned()).toContain('rotateX(0deg) rotateY(40deg)');
    pad().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(turned()).toBe('');

    // Without the drag, the story is within reach at any angle; the edges are not
    pick(toolSelectOf('Viewport'), 'free');
    button('Turn the device by dragging').click();
    expect(handle('width')).not.toBeNull();
    pick(toolSelectOf('Angle'), 'corner');
    expect(document.querySelector('.soroe-turn-pad')).toBeNull();
    expect(document.querySelector('[aria-label="Viewport width handle"]')).toBeNull();
    button('Device frame').click();
    expect(turned()).toBe('');
    button('Device frame').click();
    pick(toolSelectOf('Angle'), 'front');
    button('Device frame').click();
    await flush();
    expect(handle('width')).not.toBeNull();
  });
});

describe('a device', () => {
  test('keeps its size: it can only be turned, until a custom size starts from it', async () => {
    const free = '[aria-label="Viewport size"] input, .soroe-viewport-handles > *';
    expect($$(free)).toHaveLength(0);
    expect($('.soroe-fixed-size').textContent).toBe('402 × 874');
    expect($('[aria-label="Viewport size"]').textContent).not.toContain('Aspect ratio');
    button('Rotate viewport').click();
    await flush();
    expect($('.soroe-fixed-size').textContent).toBe('874 × 402');
    button('Rotate viewport').click();
    pick(toolSelectOf('Viewport'), 'free');
    expect(viewport()).toEqual({ value: '402-874', isRotated: false });
    expect($$(free)).toHaveLength(5);
  });
});

describe('viewport size', () => {
  beforeEach(() => pick(toolSelectOf('Viewport'), 'free'));

  test('the menu has the devices under headings, with their sizes', () => {
    const texts = openList(toolSelectOf('Viewport')).map((o) => o.textContent);
    toolSelectOf('Viewport').click();
    expect(texts).toContain('iPhone 17 402×874');
    expect(texts).toContain('MacBook Air 13-inch 1470×956');
    expect(size()).toBe('402px 874px');
  });

  test('the button is only an icon; its tooltip has the name and the size as shown', () => {
    pick(toolSelectOf('Viewport'), 'iphone17');
    button('Rotate viewport').click();
    const { textContent, title, dataset } = toolSelectOf('Viewport');
    expect([textContent, title, dataset['on']]).toEqual(['', 'Viewport: iPhone 17 (874×402)', '']);
    pick(toolSelectOf('Viewport'), '');
    expect(toolSelectOf('Viewport').title).toBe('Change the size of the preview');
  });

  test('typed numbers count on Enter and on leaving, and arrows step', () => {
    type('width', '500');
    expect(viewport()).toEqual({ value: '500-874', isRotated: false });
    expect(toolSelectOf('Viewport').title).toBe('Viewport: Custom size (500×874)');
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
    pick(toolSelectOf('Viewport'), 'free');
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
    expect(viewport()).toEqual({ value: '402-874', isRotated: false }); // until it is let go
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
    expect($$('[aria-label="Viewport size"] input')).toHaveLength(0);
    expect(button('Set by this story (globals)')).toHaveProperty('disabled', true);
    expect($$('.soroe-viewport-handles > *')).toHaveLength(0);
  });
});
