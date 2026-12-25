/** The cards that are turned by hand: which side is there, and how they follow the hand. */
import { afterEach, beforeEach, describe, expect, jest, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush } from '../../dom';
import { range } from '../../range';
import { all, draw, one } from '../../stage';
import {
  angle,
  area,
  card,
  flip,
  holdFrames,
  isBack,
  letFrames,
  pointer,
  pull,
  run,
  waiting,
  withMotion,
} from './cardStage';

const ui = await import('../../../packages/ui/jsx/index');

beforeEach(holdFrames);
afterEach(letFrames);

describe('which side is there', () => {
  test('the button turns it over, and the side that is not seen is not there for anybody', async () => {
    const onSideChange = mock<(side: string) => void>(() => undefined);
    await card({ onSideChange });
    const [front, back] = all('.soroe-side');
    expect([front?.inert, back?.inert]).toEqual([false, true]);
    expect(back?.getAttribute('aria-hidden')).toBe('true');
    expect(flip().textContent).toBe('Show the back');
    flip().click();
    await flush();
    expect(onSideChange.mock.calls).toEqual([['back']]);
    expect([front?.inert, back?.inert]).toEqual([true, false]);
    expect(front?.getAttribute('aria-hidden')).toBe('true');
    expect(flip().textContent).toBe('Show the front');
    expect(angle('y')).toBe(180);
  });

  test('a press on the card does the same, but not a press on a link on it', async () => {
    await card({ children: jsx('a', { href: '#there', children: 'Terms' }) });
    pointer(one('a'), 'pointerdown');
    pointer(one('a'), 'pointerup');
    await flush();
    expect(isBack()).toBe(false);
    pointer(area(), 'pointerdown');
    pointer(area(), 'pointerup');
    await flush();
    expect(isBack()).toBe(true);
  });

  test('the app decides with `side`, and gets its side back when it does not follow', async () => {
    jest.useFakeTimers();
    try {
      draw(ui.TiltCard, { label: 'Card', children: 'Front', back: 'Back', side: 'front' as const });
      Object.defineProperty(area(), 'offsetWidth', { value: 360, configurable: true });
      pull(200, 1000);
      pointer(area(), 'pointerup', { x: 205, t: 1200 });
      expect(angle('y')).toBe(180);
      jest.advanceTimersByTime(200);
      expect(angle('y')).toBe(0);
      expect(isBack()).toBe(false);
    } finally {
      jest.useRealTimers();
    }
    await card({ side: 'back' });
    expect(isBack()).toBe(true);
  });

  test('without a back there is no button, and a press turns nothing', async () => {
    await card({ back: undefined });
    expect(all('button')).toHaveLength(0);
    pointer(area(), 'pointerdown');
    pointer(area(), 'pointerup');
    expect(isBack()).toBe(false);
    await card({ withoutButton: true });
    expect(all('button')).toHaveLength(0);
  });

  test('a still one is not turned at all', async () => {
    await card({ still: true, appears: true });
    expect(all('button')).toHaveLength(0);
    pull(200, 100);
    expect(area().style.getPropertyValue('--turn-y')).toBe('');
  });
});

describe('under the hand', () => {
  test('it follows the finger, and turns to the nearest side when let go', async () => {
    await card();
    pull(60, 1000);
    // Half a turn is as long as the card is wide
    expect(angle('y')).toBeCloseTo(30);
    expect(area().dataset['held']).toBe('');
    pointer(area(), 'pointerup', { x: 65, t: 1200 });
    await flush();
    expect(area().dataset['held']).toBeUndefined();
    expect(angle('y')).toBe(0);
    pull(200, 1000);
    pointer(area(), 'pointerup', { x: 205, t: 1200 });
    await flush();
    expect(isBack()).toBe(true);
  });

  test('a flick turns it over after a short way', async () => {
    withMotion();
    await card();
    pull(50, 60);
    pointer(area(), 'pointerup', { x: 55, t: 62 });
    await flush();
    expect(isBack()).toBe(true);
    // It is on its way, and swings a little beyond
    expect(angle('y')).toBeLessThan(60);
    const seen: number[] = [];
    range(0, 180).forEach(() => {
      run(1);
      seen.push(angle('y'));
    });
    expect(Math.max(...seen)).toBeGreaterThan(181);
    expect(Math.max(...seen)).toBeLessThan(230);
    expect(angle('y')).toBe(180);
    expect(waiting()).toBe(0);
  });

  test('what the browser takes away for scrolling goes back, and is no press', async () => {
    await card();
    pointer(area(), 'pointerdown');
    pointer(area(), 'pointercancel');
    expect(isBack()).toBe(false);
    pull(80, 40);
    pointer(area(), 'pointercancel', { x: 85, t: 41 });
    await flush();
    expect(isBack()).toBe(false);
    expect(angle('y')).toBe(0);
  });

  test('the end of a pull is not a press on what the card is in', async () => {
    await card();
    const onClick = mock(() => undefined);
    document.body.addEventListener('click', onClick);
    pull(60, 1000);
    pointer(area(), 'pointerup', { x: 65, t: 1200 });
    area().click();
    expect(onClick).not.toHaveBeenCalled();
    await flush(5);
    area().click();
    expect(onClick).toHaveBeenCalledTimes(1);
    document.body.removeEventListener('click', onClick);
  });

  test('it leans under a mouse and lies flat again after it, but not under a finger', async () => {
    withMotion();
    await card();
    area().getBoundingClientRect = () => new DOMRect(0, 0, 360, 220);
    pointer(area(), 'pointermove', { x: 360, y: 0 });
    expect(waiting()).toBe(0);
    pointer(area(), 'pointermove', { x: 360, y: 0, pointerType: 'mouse' });
    run(120);
    // Pressed down at its right end and at its top
    expect(angle('y')).toBeGreaterThan(5);
    expect(angle('x')).toBeGreaterThan(5);
    pointer(area(), 'pointerleave');
    run(200);
    expect([angle('x'), angle('y')]).toEqual([0, 0]);
  });

  test('with less motion it does not lean and is at rest at once', async () => {
    await card({ appears: true });
    pointer(area(), 'pointermove', { x: 300, y: 20, pointerType: 'mouse' });
    flip().click();
    await flush();
    expect(waiting()).toBe(0);
    expect([angle('x'), angle('y')]).toEqual([0, 180]);
  });

  test('a picture on it is not dragged away by the browser', async () => {
    await card({ image: 'data:,' });
    const event = new Event('dragstart', { bubbles: true, cancelable: true });
    one('.soroe-image').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('coming in', () => {
  const realObserver = globalThis.IntersectionObserver;
  afterEach(() => {
    globalThis.IntersectionObserver = realObserver;
  });

  test('it waits until it is seen, and then turns to its front', async () => {
    let seen: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
    const disconnect = mock(() => undefined);
    class Observer {
      constructor(onSeen: typeof seen) {
        seen = onSeen;
      }
      observe = (): void => undefined;
      disconnect = disconnect;
    }
    globalThis.IntersectionObserver = Observer as unknown as typeof IntersectionObserver;
    withMotion();
    await card({ appears: true });
    expect(area().dataset['waits']).toBe('');
    seen?.([{ isIntersecting: false }]);
    expect(waiting()).toBe(0);
    seen?.([{ isIntersecting: true }]);
    expect(area().dataset['waits']).toBeUndefined();
    expect(area().dataset['appears']).toBe('');
    expect(angle('y')).toBe(-160);
    // Which side is drawn goes by the angle: Safari's engine cannot be trusted with it
    expect(area().style.getPropertyValue('--back')).toBe('visible');
    run(240);
    expect(angle('y')).toBe(0);
    expect(area().style.getPropertyValue('--back')).toBe('hidden');
    expect(disconnect).toHaveBeenCalled();
  });

  test('one that never was seen waits no more once it does not come in', async () => {
    class Observer {
      observe = (): void => undefined;
      disconnect = (): void => undefined;
    }
    globalThis.IntersectionObserver = Observer as unknown as typeof IntersectionObserver;
    await card({ appears: true });
    await card({ appears: false });
    expect(area().dataset['waits']).toBeUndefined();
  });
});
