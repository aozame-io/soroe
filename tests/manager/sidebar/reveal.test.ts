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
