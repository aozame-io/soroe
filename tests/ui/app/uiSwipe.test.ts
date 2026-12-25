/** A row with actions behind it: shown by a swipe, and by its button without one. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { shownAt, staysOpen } = await import('../../../packages/ui/jsx/lib/swipe');

afterEach(clear);

type At = { x?: number; y?: number; t?: number };

/** happy-dom's PointerEvent keeps neither the place nor the time it is given: they are set here. */
function pointer(el: Element, type: string, at: At = {}): void {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { clientX: at.x ?? 0, clientY: at.y ?? 0, pointerId: 1 });
  Object.defineProperty(event, 'button', { value: 0 });
  Object.defineProperty(event, 'timeStamp', { value: at.t ?? 0 });
  el.dispatchEvent(event);
}

describe('how much shows', () => {
  test('a move towards the start shows the actions, never more than all of them', () => {
    expect(shownAt(-60, false, 180, -1)).toBe(60);
    expect(shownAt(-500, false, 180, -1)).toBe(180);
    expect(shownAt(60, false, 180, -1)).toBe(0);
    expect(shownAt(60, true, 180, -1)).toBe(120);
  });

  test('where lines go from right to left, the other way', () => {
    expect(shownAt(60, false, 180, 1)).toBe(60);
    expect(shownAt(-60, true, 180, 1)).toBe(120);
  });

  test('let go slowly, more than half stays; a flick goes its own way', () => {
    expect(staysOpen(100, 0, 180)).toBe(true);
    expect(staysOpen(80, 0, 180)).toBe(false);
    expect(staysOpen(20, 0.5, 180)).toBe(true);
    expect(staysOpen(160, -0.5, 180)).toBe(false);
  });
});

describe('the row', () => {
  let pressed: string[] = [];
  const row = (): { more: HTMLElement; content: HTMLElement; panel: HTMLElement } => {
    pressed = [];
    draw(ui.SwipeActions, {
      label: 'Actions for Buy milk',
      actions: [
        { label: 'Archive', onPress: () => pressed.push('archive') },
        { label: 'Delete', tone: 'danger' as const, onPress: () => pressed.push('delete') },
      ],
      children: 'Buy milk',
    });
    const more = named('Actions for Buy milk');
    const panel = one(`#${CSS.escape(more.getAttribute('aria-controls') ?? '')}`);
    Object.defineProperty(panel, 'offsetWidth', { value: 180, configurable: true });
    return { more, content: more.parentElement as HTMLElement, panel };
  };
  const isOpen = (more: HTMLElement): boolean => more.getAttribute('aria-expanded') === 'true';

  test('its button shows the actions and says so, and Escape puts it back with the focus', async () => {
    const { more, panel } = row();
    expect(isOpen(more)).toBe(false);
    more.click();
    await flush();
    expect(isOpen(more)).toBe(true);
    expect(panel.parentElement?.classList.contains('is-open')).toBe(true);
    panel.querySelector('button')?.focus();
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush();
    expect(isOpen(more)).toBe(false);
    expect(document.activeElement).toBe(more);
  });

  test('Escape on a row that is not open is left to what is around it', async () => {
    const { more } = row();
    let seen = 0;
    document.body.addEventListener('keydown', () => {
      seen += 1;
    });
    more.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    more.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    await flush();
    expect(seen).toBe(2);
  });

  test('an action is done once, and the row goes back', async () => {
    const { more, panel } = row();
    more.click();
    await flush();
    expect(all('button').map((el) => el.textContent)).toEqual(['', 'Archive', 'Delete']);
    panel.querySelectorAll('button')[1]?.click();
    await flush();
    expect(pressed).toEqual(['delete']);
    expect(isOpen(more)).toBe(false);
  });

  test('a swipe follows the finger, shows the actions when let go past half, and is no press', async () => {
    const { more, content, panel } = row();
    await flush(60);
    let clicks = 0;
    content.addEventListener('click', () => {
      clicks += 1;
    });
    pointer(content, 'pointerdown', { x: 300, y: 10 });
    pointer(content, 'pointermove', { x: 296, y: 10, t: 100 });
    expect(content.style.translate).toBe('');
    pointer(content, 'pointermove', { x: 180, y: 12, t: 400 });
    expect(content.style.translate).toBe('-120px 0');
    expect(panel.style.visibility).toBe('visible');
    pointer(content, 'pointerup', { x: 180, y: 12, t: 800 });
    content.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await flush();
    expect([content.style.translate, panel.style.visibility, clicks]).toEqual(['', '', 0]);
    expect(isOpen(more)).toBe(true);
    // The next press is a press again
    content.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clicks).toBe(1);
  });

  test('a swipe back closes it, and a short one leaves it as it was', async () => {
    const { more, content } = row();
    more.click();
    await flush(60);
    pointer(content, 'pointerdown', { x: 100 });
    pointer(content, 'pointermove', { x: 130, t: 300 });
    pointer(content, 'pointerup', { x: 130, t: 700 });
    await flush();
    expect(isOpen(more)).toBe(true);
    pointer(content, 'pointerdown', { x: 100 });
    pointer(content, 'pointermove', { x: 260, t: 300 });
    pointer(content, 'pointerup', { x: 260, t: 700 });
    await flush();
    expect(isOpen(more)).toBe(false);
  });

  test('up and down is scrolling: nothing moves, and what the browser takes away changes nothing', async () => {
    const { more, content } = row();
    await flush(60);
    pointer(content, 'pointerdown', { x: 300, y: 10 });
    pointer(content, 'pointermove', { x: 290, y: 80, t: 100 });
    pointer(content, 'pointerup', { x: 290, y: 80, t: 200 });
    expect(content.style.translate).toBe('');
    pointer(content, 'pointerdown', { x: 300, y: 10 });
    pointer(content, 'pointermove', { x: 150, y: 10, t: 100 });
    pointer(content, 'pointercancel', { x: 150, y: 10, t: 200 });
    await flush();
    expect([content.style.translate, isOpen(more)]).toEqual(['', false]);
  });

  test('where lines go from right to left, the swipe goes the other way', async () => {
    const { more, content } = row();
    content.style.direction = 'rtl';
    await flush(60);
    pointer(content, 'pointerdown', { x: 100 });
    pointer(content, 'pointermove', { x: 220, t: 300 });
    expect(content.style.translate).toBe('120px 0');
    pointer(content, 'pointerup', { x: 220, t: 700 });
    await flush();
    expect(isOpen(more)).toBe(true);
  });
});
