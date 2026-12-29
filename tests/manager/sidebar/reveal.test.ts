/**
 * A link to a story far down a long sidebar: the row has to stay in view while the first page
 * settles (the rows get taller once fonts and row buttons arrive), and the sidebar must not be
 * pulled back once the reader scrolls it.
 */
import { beforeAll, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';

setupDom('<nav id="side"><ul><li><a id="sel">Story</a></li></ul></nav>');

let fire: () => void = () => undefined;
let observed = 0;
let scrolls = 0;

beforeAll(async () => {
  const { default: row } = await import('../../../src/client/manager/sidebar/tree.module.css');
  const selected = document.querySelector('#sel');
  selected?.classList.add(row['is-selected'] ?? '');
  if (selected !== null)
    selected.scrollIntoView = () => {
      scrolls += 1;
    };
  globalThis.ResizeObserver = class {
    constructor(onResize: ResizeObserverCallback) {
      fire = () => {
        onResize([], this);
      };
    }
    observe(): void {
      observed += 1;
    }
    unobserve(): void {
      observed -= 1;
    }
    disconnect(): void {
      observed = 0;
    }
  };
});

async function reveal(firstPage: boolean): Promise<HTMLElement> {
  const { revealSelected } = await import('../../../src/client/manager/sidebar/reveal');
  const side = document.querySelector<HTMLElement>('#side');
  if (side === null) throw new Error('no sidebar');
  scrolls = 0;
  revealSelected(side, firstPage);
  await flush();
  return side;
}

test('a story chosen later is scrolled to once, and nothing is watched', async () => {
  await reveal(false);
  expect(scrolls).toBe(1);
  expect(observed).toBe(0);
});

test('on the first page the row is brought back when the tree changes its height', async () => {
  const side = await reveal(true);
  expect(scrolls).toBe(1);
  expect(observed).toBe(1);
  fire();
  fire();
  expect(scrolls).toBe(3);
  // the reader takes over: the sidebar stays where they put it
  side.dispatchEvent(new Event('wheel'));
  expect(observed).toBe(0);
});

test('the row is not brought back once the sidebar was scrolled without the wheel', async () => {
  const side = await reveal(true);
  // Told late: the scrolling that brought the row into view
  side.dispatchEvent(new Event('scroll'));
  expect(observed).toBe(1);
  // The scrollbar: nothing but the place says so
  side.scrollTop = 400;
  side.dispatchEvent(new Event('scroll'));
  expect(observed).toBe(0);
  side.scrollTop = 0;
});

test('nothing is scrolled when the reader was faster than the first page', async () => {
  const { revealSelected } = await import('../../../src/client/manager/sidebar/reveal');
  const side = document.querySelector<HTMLElement>('#side');
  scrolls = 0;
  if (side !== null) revealSelected(side, true);
  side?.dispatchEvent(new Event('wheel'));
  await flush();
  expect(scrolls).toBe(0);
  expect(observed).toBe(0);
});

test('after a search the tree is where it was, or at what was chosen meanwhile', async () => {
  const { keepPlace } = await import('../../../src/client/manager/sidebar/reveal');
  const side = document.querySelector<HTMLElement>('#side');
  if (side === null) throw new Error('no sidebar');
  const draw = (): void => undefined;
  side.scrollTop = 400;
  keepPlace(side, false, draw);
  expect(side.scrollTop).toBe(0);
  // Typing on, with the results scrolled
  side.scrollTop = 30;
  keepPlace(side, false, draw);
  expect(side.scrollTop).toBe(30);
  scrolls = 0;
  keepPlace(side, true, draw);
  expect(side.scrollTop).toBe(400);
  expect(scrolls).toBe(0);
  keepPlace(side, false, draw);
  await reveal(false);
  scrolls = 0;
  keepPlace(side, true, draw);
  expect(scrolls).toBe(1);
});
