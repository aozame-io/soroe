/** What is seen of a drag on its way: `animate` and scrolling are stood in for, as happy-dom has none. */
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { areaWith, byId, layOut, listHtml, point, press, type Told } from '../../dragPage';

setupDom();
const { dragArea } = await import('../../../packages/ui/drag/index');
const { comeFrom, restingBox, seenBox } = await import('../../../packages/ui/drag/boxes');
const { edgeScroll } = await import('../../../packages/ui/drag/edges');

type Played = { el: HTMLElement; frames: Keyframe[]; animation: EventTarget };
let played: Played[] = [];
let undo = (): void => undefined;
let told: Told | undefined;
beforeEach(() => {
  undo = layOut();
  played = [];
  Object.assign(Element.prototype, {
    animate(this: HTMLElement, frames: Keyframe[]) {
      const animation = Object.assign(new EventTarget(), {
        cancel: () => animation.dispatchEvent(new Event('cancel')),
      });
      played.push({ el: this, frames, animation });
      return animation;
    },
  });
});
afterEach(() => {
  told?.area.stop();
  Reflect.deleteProperty(Element.prototype, 'animate');
  document.body.replaceChildren();
  undo();
});
const ways = (): string[] =>
  played
    .filter(({ el }) => el.dataset['dragItem'] !== undefined)
    .map(({ el, frames }) => `${el.dataset['dragItem'] ?? ''} ${String(frames[0]?.['translate'])}`);
const LIST = listHtml('a', '0,0,100,200', ['1', '2', '3']);
const slow = { duration: () => 30 };
/** Long enough to look at what is on its way, also on a busy computer. */
const slower = { duration: () => 400 };

describe('on the way', () => {
  test('the others glide out of the way, and what is let go flies to its place', async () => {
    told = areaWith(dragArea, LIST, slower);
    await point('down', [10, 5]);
    await point('move', [10, 35]);
    expect(ways()).toEqual(['2 0px 20px']);
    await point('up', [10, 35]);
    const landing = document.querySelector<HTMLElement>('[data-drag-landing]');
    expect(played.some(({ el }) => el === landing)).toBe(true);
    // Two of it at once would be seen: the item shows when its picture has landed
    expect(byId('1').style.opacity).toBe('0');
    await waitFor(() => document.querySelector('[data-drag-preview]') === null);
    expect(byId('1').style.opacity).toBe('');
  });
  test('the title of a row fades, and the row is seen at once', async () => {
    const table = listHtml('a', '0,0,100,200', ['1', '2', '3'], 'style="display:table"');
    told = areaWith(dragArea, table, slower);
    await point('down', [10, 5]);
    await point('move', [10, 35]);
    await point('up', [10, 35]);
    expect(document.querySelector('[data-drag-landing] [data-drag-chip]')).not.toBeNull();
    expect(byId('1').style.opacity).toBe('');
    await waitFor(() => document.querySelector('[data-drag-preview]') === null);
  });
  test('with the keys all of them glide', async () => {
    told = areaWith(dragArea, LIST, slow);
    press(byId('1'), 'ArrowDown');
    await flush(5);
    expect(ways().toSorted()).toEqual(['1 0px -20px', '2 0px 20px']);
  });
  test('in a long list only those around the room do', async () => {
    const ids = Array.from({ length: 300 }, (_, n) => String(n));
    told = areaWith(dragArea, listHtml('a', '0,0,100,6000', ids), slow);
    await point('down', [10, 5]);
    await point('move', [10, 5005]);
    expect(ways().length).toBeLessThan(110);
    press(document.body, 'Escape');
    played = [];
    press(byId('0'), 'End');
    await flush(5);
    expect(ways()).toEqual([]);
  });
});

test('what is on its way counts as there already, and what it is in takes it along', () => {
  document.body.innerHTML = '<div data-at="100,0,50,50"><p data-at="100,10,50,20"></p></div>';
  const outer = document.querySelector('div') ?? document.body;
  const inner = document.querySelector('p') ?? document.body;
  const at = (left: number, top: number) => ({ left, right: left + 50, top, bottom: top + 20 });
  comeFrom(
    new Map([
      [outer, at(0, 0)],
      [inner, at(0, 30)],
    ]),
    100,
  );
  // The inner one goes 100 to the side with the outer one: only the way down is its own
  expect(played.map(({ frames }) => frames[0]?.['translate'])).toEqual(['-100px 0px', '0px 20px']);
  const real = globalThis.getComputedStyle;
  const styles = spyOn(globalThis, 'getComputedStyle').mockImplementation(
    (el) =>
      // A computed style lets nobody change it
      new Proxy(real(el), {
        get: (style, name): unknown =>
          name === 'translate' && el === outer ? '-40px' : Reflect.get(style, name),
      }),
  );
  expect(seenBox(inner).left).toBe(100);
  expect(restingBox(inner).left).toBe(140);
  played.forEach(({ animation }) => {
    animation.dispatchEvent(new Event('finish'));
  });
  expect(restingBox(inner).left).toBe(100);
  styles.mockRestore();
});

describe('near an edge', () => {
  const box = (): HTMLElement => {
    document.body.innerHTML =
      '<div style="overflow-y:auto" data-at="0,100,300,300"><p data-at="0,100,300,20"></p></div>';
    const el = document.querySelector('div') ?? document.body;
    let top = 0;
    Object.defineProperties(el, {
      scrollTop: { get: () => top },
      scrollBy: {
        value: (by: ScrollToOptions) => {
          top = Math.max(0, Math.min(500, top + (by.top ?? 0)));
        },
      },
    });
    return el;
  };
  test('it scrolls by itself, faster the nearer, once for each frame, until the end', async () => {
    const el = box();
    const seen: number[] = [];
    let y = 398;
    const scroll = edgeScroll(() => {
      seen.push(el.scrollTop);
      // What the area does: the same pointer is over something else now
      scroll.at({ x: 150, y }, el.firstElementChild);
    });
    let frames = 0;
    let isCounting = true;
    const count = (): void => {
      frames += 1;
      if (isCounting) requestAnimationFrame(count);
    };
    count();
    scroll.at({ x: 150, y }, el.firstElementChild);
    await waitFor(() => el.scrollTop === 500);
    isCounting = false;
    expect(seen.length).toBeLessThanOrEqual(frames + 2);
    const last = seen.length;
    await flush(30);
    expect(seen.length).toBe(last);
    y = 102;
    scroll.at({ x: 150, y }, el.firstElementChild);
    await waitFor(() => el.scrollTop < 500);
    scroll.stop();
    const now = el.scrollTop;
    await flush(30);
    expect(el.scrollTop).toBe(now);
  });
  test('away from the edges it stays', async () => {
    const el = box();
    const scroll = edgeScroll(() => undefined);
    scroll.at({ x: 150, y: 250 }, el.firstElementChild);
    await flush(30);
    expect(el.scrollTop).toBe(0);
    scroll.stop();
  });
});
