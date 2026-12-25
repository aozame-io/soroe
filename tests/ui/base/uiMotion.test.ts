/** How things come and go where CSS alone cannot do it: `animate` is stood in for, as happy-dom has none. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import type { ComponentType } from '../../../vendor/preact';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { glide, leave, motionMs, slideMark, topsOf } =
  await import('../../../packages/ui/jsx/motion');

type Played = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions };
let played: Played[] = [];
const cancel = mock();

/** The lengths on the page. happy-dom does not give the tokens of the page to what is in it. */
let tokens: Record<string, string> = {};
const lengths = (fast: string, slow = fast): void => {
  tokens = { '--soroe-motion-fast': fast, '--soroe-motion-slow': slow };
};
/** An element on the page, where the lengths reach it. */
const placed = (tag: string): HTMLElement => {
  const el = document.createElement(tag);
  document.body.append(el);
  return el;
};
let styles: { mockRestore: () => void };
beforeEach(() => {
  const real = globalThis.getComputedStyle;
  styles = spyOn(globalThis, 'getComputedStyle').mockImplementation((el) =>
    Object.assign(real(el), { getPropertyValue: (name: string) => tokens[name] ?? '' }),
  );
  played = [];
  cancel.mockClear();
  lengths('0.02s', '40ms');
  Object.assign(Element.prototype, {
    animate(this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
      played.push({ el: this, frames, options });
      return Object.assign(new EventTarget(), { cancel });
    },
  });
});
afterEach(() => {
  clear();
  Reflect.deleteProperty(Element.prototype, 'animate');
  styles.mockRestore();
  document.body.replaceChildren();
});

const at = (el: Element, left: number, top: number, width = 50): void => {
  el.getBoundingClientRect = () => new DOMRect(left, top, width, 20);
};

test('the lengths are those of the page, in s or in ms, and none where it says nothing', () => {
  const el = document.body;
  expect([motionMs(el, 'fast'), motionMs(el, 'slow')]).toEqual([20, 40]);
  tokens = {};
  expect(motionMs(el, 'fast')).toBe(0);
});

describe('a list', () => {
  const list = (): HTMLElement => {
    const el = placed('ul');
    el.innerHTML = '<li></li><li></li><li></li>';
    [...el.children].forEach((row, i) => at(row, 0, i * 30));
    return el;
  };
  test('those that moved come from where they were, the others stay', () => {
    const el = list();
    const before = topsOf(el);
    const [a, b] = el.children;
    if (a === undefined || b === undefined) throw new Error('no rows');
    at(a, 0, 30);
    at(b, 0, 0);
    glide(el, before);
    expect(played.map(({ el: row, frames }) => [row, frames[0]?.['translate']])).toEqual([
      [a, '0 -30px'],
      [b, '0 30px'],
    ]);
    glide(el, topsOf(el)); // moved again on the way: from where it is seen
    expect(cancel).toHaveBeenCalledTimes(2);
  });
  test('without motion nothing plays', () => {
    lengths('0s');
    const el = list();
    glide(el, new Map([...el.children].map((row) => [row, 500])));
    expect(played).toEqual([]);
  });
  test('the items of a SortableList glide when the user moves one', async () => {
    const show = (...ids: string[]): void =>
      draw(ui.SortableList as ComponentType<object>, {
        label: 'Tasks',
        items: ids.map((id) => ({ id, title: id })),
        onOrder: (items: { id: string }[]) => show(...items.map(({ id }) => id)),
      });
    show('a', 'b');
    await flush();
    // Where a row is follows from its place in the list
    all('li').forEach((row) => {
      row.getBoundingClientRect = () => new DOMRect(0, all('li').indexOf(row) * 30, 100, 30);
    });
    const key = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true });
    named('Move a').dispatchEvent(key);
    await waitFor(() => played.length === 2);
    expect(all('li').map((row) => row.textContent)).toEqual(['b', 'a']);
  });
});

describe('the mark of the chosen one', () => {
  test('comes from the one before, and the first one is just there', () => {
    const [group, a, b] = ['div', 'button', 'button'].map(placed);
    if (group === undefined || a === undefined || b === undefined) throw new Error('no parts');
    group.append(a, b);
    at(a, 10, 0, 100);
    at(b, 110, 0, 50);
    slideMark(group, a);
    slideMark(group, a);
    expect(played).toEqual([]);
    slideMark(group, b);
    expect(played[0]).toMatchObject({
      el: b,
      frames: [{ transform: 'translate(-100px, 0px) scaleX(2)' }, { transform: 'none' }],
      options: { duration: 20, pseudoElement: '::after' },
    });
    at(a, 0, 0, 0); // not drawn, as in a panel that is hidden
    slideMark(group, a);
    b.remove();
    slideMark(group, b);
    expect(played).toHaveLength(1);
  });
  test.each(['Tabs', 'SegmentedControl'] as const)('in %s', async (name) => {
    const items = ['a', 'b'].map((id) => ({ id, title: id }));
    const show = (selected: string): void =>
      draw(ui[name]<string>, { label: 'Views', items, selected, onSelect: mock() });
    show('a');
    await flush();
    all('*').forEach((el) => {
      at(el, 0, 0);
    });
    show('b');
    await waitFor(() => played.length === 1);
    expect(played[0]?.el.textContent).toBe('b');
  });
});

describe('what leaves', () => {
  test('goes once, after it has faded, and nothing in it can be pressed meanwhile', async () => {
    const el = placed('div');
    const done = mock((): void => undefined);
    leave(el, done);
    leave(el, done);
    expect(done).not.toHaveBeenCalled();
    expect(el.inert).toBe(true);
    await waitFor(() => done.mock.calls.length > 0);
    // The app kept it: it shows again
    await waitFor(() => cancel.mock.calls.length > 0);
    expect(el.inert).toBe(false);
    expect(done).toHaveBeenCalledTimes(1);
  });
  test('without motion, or without an element, it goes at once', () => {
    lengths('0s');
    const done = mock((): void => undefined);
    leave(placed('div'), done);
    leave(null, done);
    expect(done).toHaveBeenCalledTimes(2);
  });
  test('a toast fades out when it is closed', async () => {
    const onClose = mock();
    draw(ui.Toast, { children: 'Saved', onClose });
    await flush();
    one('button').click();
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => onClose.mock.calls.length > 0);
    expect(played).toHaveLength(1);
  });
});
