/** What the canvas half of the Elements panel hears of the page, and that it stops (happy-dom). */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import type { followPage } from '../../../../src/ui/addons/devtools/elements/follow';
import { flush, setupDom } from '../../../support/dom';

setupDom('<div id="storybook-root"><p id="p">x</p></div>');

let create: typeof followPage;
beforeAll(async () => {
  ({ followPage: create } = await import('../../../../src/ui/addons/devtools/elements/follow'));
});

let heard = 0;
let isPointing = false;
const chosen: Element[] = [];
let page: ReturnType<typeof followPage>;
beforeEach(() => {
  document.head.replaceChildren(document.createElement('style'));
  heard = 0;
  page = create({
    changed: () => {
      heard += 1;
    },
    isPointing: () => isPointing,
    over: () => undefined,
    chosen: (el) => {
      chosen.push(el);
    },
  });
});
afterEach(() => {
  page.stop();
});

const paragraph = (): Element => {
  const el = document.querySelector('#p');
  if (el === null) throw new Error('no #p');
  return el;
};
const CHANGES: [what: string, change: () => unknown][] = [
  ['an attribute', () => paragraph().toggleAttribute('hidden')],
  [
    'the words of a text',
    () => {
      const text = paragraph().firstChild;
      if (text !== null) text.nodeValue = `${text.nodeValue ?? ''}!`;
    },
  ],
  ['a new element', () => paragraph().append(document.createElement('b'))],
  ['new styles', () => document.head.append(document.createElement('style'))],
  [
    // It does not bubble
    'a style sheet that has come in',
    () => document.head.querySelector('style')?.dispatchEvent(new Event('load')),
  ],
  ['another size of the window', () => globalThis.dispatchEvent(new Event('resize'))],
];

test.each(CHANGES)('%s is heard, and no longer once it has stopped', async (_, change) => {
  page.start();
  change();
  await flush();
  expect(heard).toBeGreaterThan(0);
  page.stop();
  heard = 0;
  change();
  await flush();
  expect(heard).toBe(0);
});

test('the press that chooses an element is not for the story, and every other one is', () => {
  const PRESS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
  const inStory: string[] = [];
  const hear = ({ type }: Event): void => {
    inStory.push(type);
  };
  const el = paragraph();
  Object.assign(document, { elementFromPoint: () => el });
  PRESS.forEach((type) => {
    el.addEventListener(type, hear);
  });
  const press = (): boolean[] =>
    PRESS.map((type) =>
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true })),
    );
  page.start();
  press();
  expect(inStory).toEqual(PRESS);
  expect(chosen).toEqual([]);
  isPointing = true;
  inStory.length = 0;
  // Nothing of the browser either, such as following a link
  expect(press()).toEqual(PRESS.map(() => false));
  isPointing = false;
  expect(inStory).toEqual([]);
  expect(chosen).toEqual([el]);
});
