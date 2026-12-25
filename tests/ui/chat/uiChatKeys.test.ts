/** Which key sends a message, and how a list follows its end. */
import { describe, expect, mock, spyOn, test } from 'bun:test';

import { END_SLACK, followEnd, isAtEnd } from '../../../packages/ui/jsx/lib/chatFollow';
import {
  sendKeyOf,
  sends,
  typesOnScreen,
  type SendKey,
} from '../../../packages/ui/jsx/lib/chatKeys';
import { flush, setupDom } from '../../dom';

setupDom();
const nothing = (): ReturnType<typeof mock<() => void>> => mock(() => undefined);

const key = (more: Partial<SendKey> = {}): SendKey => ({
  key: 'Enter',
  keyCode: 13,
  isComposing: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  ...more,
});

describe('the key that sends', () => {
  test('Enter sends, Shift+Enter and Alt+Enter are a new line, other keys are text', () => {
    expect(sends(key(), 'enter', false)).toBe(true);
    expect(sends(key({ shiftKey: true }), 'enter', false)).toBe(false);
    expect(sends(key({ altKey: true }), 'enter', false)).toBe(false);
    expect(sends(key({ key: 'a', keyCode: 65 }), 'enter', false)).toBe(false);
  });
  test('the Enter that ends a conversion never sends, also as Safari tells it', () => {
    expect(sends(key({ isComposing: true }), 'enter', false)).toBe(false);
    // Safari: the conversion is over by then, only the key code says what the key was for
    expect(sends(key({ keyCode: 229 }), 'enter', false)).toBe(false);
    expect(sends(key({ keyCode: 229, ctrlKey: true }), 'mod-enter', false)).toBe(false);
  });
  test('a conversion is read from the event of the browser where the framework wraps it', () => {
    const { isComposing: _, ...rest } = key();
    expect(sendKeyOf({ ...rest, nativeEvent: { isComposing: true } }).isComposing).toBe(true);
    expect(sendKeyOf({ ...rest, isComposing: true }).isComposing).toBe(true);
    expect(sendKeyOf(rest)).toEqual(key());
  });
  test('with `mod-enter` only Ctrl or ⌘ with Enter sends; they send with `enter` too', () => {
    expect(sends(key(), 'mod-enter', false)).toBe(false);
    expect(sends(key({ ctrlKey: true }), 'mod-enter', false)).toBe(true);
    expect(sends(key({ metaKey: true }), 'mod-enter', false)).toBe(true);
    expect(sends(key({ metaKey: true }), 'enter', false)).toBe(true);
  });
  test('on a keyboard on the screen Enter is a new line', () => {
    expect(sends(key(), 'enter', true)).toBe(false);
    expect(sends(key({ ctrlKey: true }), 'enter', true)).toBe(true);
  });
  test('typing is on the screen where there is no hover and the pointer is a finger', () => {
    const asked: string[] = [];
    const real = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) => {
      asked.push(query);
      return { matches: true };
    }) as typeof matchMedia;
    try {
      expect(typesOnScreen()).toBe(true);
      expect(asked).toEqual(['(hover: none) and (pointer: coarse)']);
    } finally {
      globalThis.matchMedia = real;
    }
  });
});

/** A box that scrolls, with sizes that the test sets: happy-dom lays nothing out. */
function scroller(clientHeight: number, scrollHeight: number) {
  const el = document.createElement('div');
  el.append(document.createElement('div'));
  const size = { scrollHeight };
  Object.defineProperty(el, 'clientHeight', { get: () => clientHeight });
  Object.defineProperty(el, 'scrollHeight', { get: () => size.scrollHeight });
  document.body.append(el);
  const grow = async (to: number): Promise<void> => {
    size.scrollHeight = to;
    el.firstElementChild?.append('more');
    await flush();
  };
  const scrollTo = (top: number): void => {
    el.scrollTop = top;
    el.dispatchEvent(new Event('scroll'));
  };
  return { el, grow, scrollTo };
}

describe('a list that follows its end', () => {
  test('the end is reached within a few pixels', () => {
    const box = { clientHeight: 100, scrollHeight: 500, scrollTop: 400 };
    expect(isAtEnd(box)).toBe(true);
    expect(isAtEnd({ ...box, scrollTop: 400 - END_SLACK })).toBe(true);
    expect(isAtEnd({ ...box, scrollTop: 399 - END_SLACK })).toBe(false);
    expect(isAtEnd({ ...box, scrollTop: 390 }, 5)).toBe(false);
  });
  test('it starts at the end and stays there while more comes in', async () => {
    const { el, grow } = scroller(100, 500);
    const onAway = mock<(isAway: boolean) => void>(() => undefined);
    const follow = followEnd(el, onAway);
    expect(el.scrollTop).toBe(500);
    await grow(800);
    expect(el.scrollTop).toBe(800);
    expect(onAway).not.toHaveBeenCalled();
    follow.stop();
  });
  test('after scrolling away nothing moves, and it tells that there is more below, once', async () => {
    const { el, grow, scrollTo } = scroller(100, 500);
    const onAway = mock<(isAway: boolean) => void>(() => undefined);
    const follow = followEnd(el, onAway);
    scrollTo(100);
    expect(onAway).not.toHaveBeenCalled();
    await grow(800);
    await grow(900);
    expect(el.scrollTop).toBe(100);
    expect(onAway.mock.calls).toEqual([[true]]);
    follow.stop();
  });
  test.each([
    ['at the very top, where no browser does', 0, true, 400],
    ['further down in a browser that does not keep it itself', 100, false, 500],
    ['further down the browser does it', 100, true, 100],
  ])('older messages leave what is read in its place: %s', async (_, at, anchors, then) => {
    const { el, grow, scrollTo } = scroller(100, 500);
    const list = el.firstElementChild ?? el;
    const first = document.createElement('article');
    list.append(first);
    let above = 0;
    const topAt = (top: () => number) => () => ({ top: top() }) as DOMRect;
    first.getBoundingClientRect = topAt(() => above - el.scrollTop);
    el.getBoundingClientRect = topAt(() => 0);
    const css = spyOn(globalThis, 'CSS', 'get').mockReturnValue({
      supports: () => anchors,
    } as never);
    const follow = followEnd(el, () => undefined);
    scrollTo(at);
    // The line that says it loads: seen at the top, and nothing moves for it
    above = 40;
    list.prepend('Loading');
    await grow(540);
    expect(el.scrollTop).toBe(at === 0 || anchors ? at : at + 40);
    above = 400;
    list.prepend(document.createElement('article'));
    await grow(900);
    expect(el.scrollTop).toBe(at === 0 ? then - 40 : then);
    follow.stop();
    css.mockRestore();
  });
  test('scrolling back to the end follows again', async () => {
    const { el, grow, scrollTo } = scroller(100, 500);
    const onAway = mock<(isAway: boolean) => void>(() => undefined);
    const follow = followEnd(el, onAway);
    scrollTo(100);
    await grow(800);
    scrollTo(700);
    expect(onAway.mock.calls).toEqual([[true], [false]]);
    await grow(1000);
    expect(el.scrollTop).toBe(1000);
    follow.stop();
  });
  test('`toEnd` goes there and follows again; after `stop` nothing is heard', async () => {
    const { el, grow, scrollTo } = scroller(100, 500);
    const onAway = mock<(isAway: boolean) => void>(() => undefined);
    const follow = followEnd(el, onAway);
    scrollTo(100);
    await grow(800);
    follow.toEnd();
    expect(el.scrollTop).toBe(800);
    expect(onAway.mock.calls).toEqual([[true], [false]]);
    follow.stop();
    await grow(1200);
    scrollTo(0);
    await grow(1300);
    expect(el.scrollTop).toBe(0);
    expect(onAway).toHaveBeenCalledTimes(2);
  });
  test('a change of the height without a change of the page is followed too', () => {
    const { el } = scroller(100, 500);
    const watched: Element[] = [];
    let changed: (() => void) | undefined;
    const real = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(heard: () => void) {
        changed = heard;
      }
      observe(target: Element): void {
        watched.push(target);
      }
      disconnect(): void {
        changed = undefined;
      }
    } as unknown as typeof ResizeObserver;
    try {
      const follow = followEnd(el, nothing());
      expect(watched).toEqual([el, el.firstElementChild as Element]);
      el.scrollTop = 0;
      changed?.();
      expect(el.scrollTop).toBe(500);
      follow.stop();
      expect(changed).toBeUndefined();
    } finally {
      globalThis.ResizeObserver = real;
    }
  });
});
