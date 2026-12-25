/** The rulers of the measure addon (happy-dom; e2e/addonMeasure.spec.ts has the real layout). */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import type { Rulers } from '#ui/page/rulers';

import { setupDom } from '../../dom';

setupDom('<div id="a"></div><div id="b"></div><input id="field" />');

test('the hover boxes: focus by Tab, a pause, and a canvas that is zoomed', async () => {
  const { canvasScale } = await import('#ui/page/scale');
  const { createHoverOverlay } = await import('#ui/page/overlay');
  const drawn: (string | undefined)[] = [];
  const overlay = createHoverOverlay({
    name: 'soroeTest',
    label: (el) => el.id,
    onDraw: (el) => {
      drawn.push(el?.id);
    },
  });
  overlay.enable();
  const field = document.querySelector('#field');
  if (field === null) throw new Error('no field');
  let visible = false;
  Object.defineProperty(field, 'matches', { configurable: true, value: () => visible });
  field.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
  expect(drawn).toEqual([]);
  visible = true;
  field.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
  overlay.setPaused(true);
  overlay.setPaused(false);
  expect(drawn).toEqual(['field', undefined, 'field']);
  Reflect.deleteProperty(field, 'matches');
  overlay.disable();

  const frame = document.createElement('div'); // happy-dom loads no iframe
  document.body.append(frame);
  const own = Object.getOwnPropertyDescriptor(globalThis, 'frameElement');
  const setFrame = (get: () => unknown): void => {
    Object.defineProperty(globalThis, 'frameElement', { configurable: true, get });
  };
  setFrame(() => frame);
  expect(canvasScale()).toBe(1);
  frame.style.transform = 'scale(0.5)';
  expect(canvasScale()).toBe(0.5);
  frame.remove();
  setFrame(() => null);
  expect(canvasScale()).toBe(1);
  setFrame(() => {
    throw new DOMException('another origin', 'SecurityError');
  });
  expect(canvasScale()).toBe(1);
  if (own === undefined) Reflect.deleteProperty(globalThis, 'frameElement');
  else Object.defineProperty(globalThis, 'frameElement', own);
});

describe('on the page', () => {
  const paused: boolean[] = [];
  let rulers: Rulers;
  let under: Element | null = null;
  const root = (): ShadowRoot => {
    const found = document.querySelector('[data-soroe-ruler]')?.shadowRoot;
    if (!found) throw new Error('no rulers');
    return found;
  };
  const labels = (): string[] =>
    [...root().querySelectorAll('.marks .label')].map((l) => l.textContent);
  const guides = (): HTMLElement[] => [...root().querySelectorAll<HTMLElement>('.guide')];
  const find = (selector: string): HTMLElement => {
    const el = root().querySelector<HTMLElement>(selector);
    if (el === null) throw new Error(`no ${selector}`);
    return el;
  };
  const pointer = (type: string, x: number, y: number, more: PointerEventInit = {}, on?: Element) =>
    (on ?? document.body).dispatchEvent(
      new PointerEvent(type, {
        clientX: x,
        clientY: y,
        buttons: type === 'pointerup' ? 0 : 1,
        pointerType: 'mouse',
        bubbles: true,
        composed: true,
        cancelable: true,
        ...more,
      }),
    );
  const hover = (el: Element | null, altKey: boolean): void => {
    under = el;
    pointer('pointermove', 1, 1, { buttons: 0, altKey });
  };

  beforeAll(async () => {
    const { createRulers } = await import('#ui/page/rulers');
    document.elementFromPoint = () => under;
    document.elementsFromPoint = () => (under === null ? [] : [under]);
    HTMLElement.prototype.setPointerCapture = () => undefined;
    const place = (id: string, box: DOMRect): Element => {
      const el = document.querySelector(id);
      if (el === null) throw new Error(`no ${id}`);
      el.getBoundingClientRect = () => box;
      return el;
    };
    place('#a', new DOMRect(100, 100, 50, 20));
    place('#b', new DOMRect(100, 160, 50, 20));
    rulers = createRulers((next) => {
      paused.push(next);
    });
  });
  afterEach(() => {
    rulers.disable();
    under = null;
  });

  test('a drag measures from edge to edge; the click that ends it is not for the story', async () => {
    rulers.enable();
    rulers.enable();
    let clicks = 0;
    document.body.addEventListener('click', () => {
      clicks += 1;
    });
    under = document.querySelector('#a');
    pointer('pointerdown', 102, 110);
    pointer('pointermove', 103, 110);
    expect(labels()).toEqual([]); // not yet a drag
    pointer('pointermove', 140, 111, { shiftKey: true });
    pointer('pointermove', 149, 112, { shiftKey: true });
    expect(labels()).toEqual(['50']);
    const select = new Event('selectstart', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(select);
    expect(select.defaultPrevented).toBe(true);
    pointer('pointerup', 149, 112);
    document.body.click();
    expect(clicks).toBe(0);
    await Bun.sleep(1);
    document.body.click();
    expect(clicks).toBe(1);

    under = null;
    pointer('pointerdown', 0, 0);
    expect(labels()).toEqual([]);
    pointer('pointermove', 30, 40);
    expect(labels()).toEqual(['30 × 40  ⤡ 50']);
    globalThis.dispatchEvent(new Event('scroll'));
    globalThis.dispatchEvent(new Event('resize'));
    expect(labels()).toHaveLength(1);
    // Let go outside the window
    pointer('pointermove', 50, 60, { buttons: 0 });
    expect(paused.at(-1)).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(labels()).toEqual([]);
    await Bun.sleep(1); // no click came: later ones reach the story again
  });

  test('dragging in a field, a touch and another button do not measure', () => {
    rulers.enable();
    const field = document.querySelector('#field') ?? undefined;
    (
      [
        [{}, field],
        [{ pointerType: 'touch' }, undefined],
        [{ button: 2 }, undefined],
      ] as const
    ).forEach(([more, on]) => {
      pointer('pointerdown', 0, 0, more, on);
      pointer('pointermove', 90, 90, more, on);
      expect(labels()).toEqual([]);
    });
  });

  test('Alt shows the gap from the element it was pressed on', () => {
    rulers.enable();
    const [a, b] = [document.querySelector('#a'), document.querySelector('#b')];
    hover(a, false);
    hover(a, true);
    expect(paused.at(-1)).toBe(true);
    hover(b, true);
    hover(b, true);
    expect(labels()).toEqual(['40']);
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' }));
    expect(labels()).toEqual([]);
    expect(paused.at(-1)).toBe(false);
    hover(b, true);
    hover(a, true);
    expect(labels()).toEqual(['40']);
    hover(a, false);
    expect(labels()).toEqual([]);
    hover(null, true);
    hover(document.body, true);
    expect(labels()).toEqual([]);
    document.dispatchEvent(new PointerEvent('pointerleave'));
    document.dispatchEvent(new PointerEvent('pointercancel'));
  });

  test('guides: click, drag out, arrow keys, Delete, back on the ruler, all at once', () => {
    rulers.enable();
    const top = find('.ruler.top');
    const key = (on: Element, name: string, shiftKey = false): boolean =>
      on.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, cancelable: true }));
    const values = (): (string | null)[] => guides().map((g) => g.getAttribute('aria-valuenow'));

    top.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: 120, clientY: 5 }));
    expect(values()).toEqual(['120']);
    expect(find('.corner').hidden).toBe(false);
    pointer('pointerdown', 200, 5, {}, top);
    pointer('pointermove', 200, 10, {}, top);
    pointer('pointermove', 200, 40, {}, top);
    pointer('pointermove', 200, 60, {}, top);
    pointer('pointerup', 200, 60, {}, top);
    top.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: 200, clientY: 60 }));
    expect(values()).toEqual(['120', '60']);

    const [first, second] = guides();
    if (first === undefined || second === undefined) throw new Error('two guides expected');
    key(first, 'ArrowRight', true);
    key(first, 'ArrowLeft');
    expect(key(first, 'x')).toBe(true); // the catalog's shortcuts still work
    expect(values()).toEqual(['129', '60']);
    pointer('pointerdown', 129, 100, { button: 2 }, first);
    pointer('pointerdown', 129, 100, {}, first);
    pointer('pointermove', 5, 100, {}, first);
    pointer('pointerup', 5, 100, {}, first);
    expect(values()).toEqual(['60']);
    key(second, 'Delete');
    expect(values()).toEqual([]);

    // Neither a right button nor a drag that is called off adds one
    pointer('pointerdown', 200, 5, { button: 2 }, top);
    pointer('pointerdown', 200, 5, {}, top);
    pointer('pointercancel', 200, 5, {}, top);
    pointer('pointermove', 200, 90, {}, top);
    expect(values()).toEqual([]);
    pointer('pointerdown', 200, 5, {}, top);
    pointer('pointerup', 200, 5, {}, top);

    top.click(); // by keyboard: no place, so the middle
    find('.ruler.left').click();
    expect(values()).toEqual([String(innerWidth / 2), String(innerHeight / 2)]);
    rulers.disable();
    rulers.enable();
    expect(guides()).toHaveLength(2);
    find('.corner').click();
    expect(guides()).toHaveLength(0);
  });

  test('the scales mark the hovered element; the hint stays away once closed', async () => {
    rulers.enable();
    rulers.shade(document.querySelector('#a'));
    expect(find('.top .shade').style.left).toBe('100px');
    expect(find('.left .shade').style.height).toBe('20px');
    rulers.shade(null);
    expect(find('.top .shade').hidden).toBe(true);
    rulers.disable();

    const { createHint } = await import('#ui/page/hint');
    const { sayWith } = await import('#ui/page/say');
    localStorage.clear();
    const hint = createHint(sayWith());
    hint.label();
    expect(hint.el.textContent).toContain('Drag to measure. Hold Alt');
    hint.el.querySelector('button')?.click();
    hint.dismiss();
    expect(createHint(sayWith()).el.hidden).toBe(true);

    // With storage off it still shows, and closes
    const { localStorage: storage } = globalThis;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => {
        throw new DOMException('off', 'SecurityError');
      },
    });
    const again = createHint(sayWith());
    expect(again.el.hidden).toBe(false);
    again.dismiss();
    expect(again.el.hidden).toBe(true);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  });
});
