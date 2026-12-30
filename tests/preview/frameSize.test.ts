/**
 * An embedded story tells the page around it its size (happy-dom, which lays nothing out: the boxes are
 * the test's). e2e/storySize.spec.ts has the real layout.
 */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import type { StoryContext } from '../../src/shared/types';
import { runStoryHooks } from '../../src/story/run/hub';
import { setupDom } from '../support/dom';

setupDom('<div id="storybook-root"><button>Buy</button></div><div id="docs-root" hidden></div>');

let resized = (): void => undefined;
let root: HTMLElement;
let button: HTMLElement;
let withoutEmbed = -1;

const lay = (el: Element, [x, y, width, height]: [number, number, number, number]): void => {
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => new DOMRect(x, y, width, height),
  });
};

const sent: [unknown, unknown][] = [];
const page = {
  postMessage: (msg: unknown, origin: unknown) => sent.push([msg, origin]),
} as unknown as Window;
const draw = (): Promise<unknown> =>
  runStoryHooks('rendered', { id: 'a--one' } as unknown as StoryContext);
const sizes = (): number[][] =>
  sent.map(([msg]) => {
    const { width, height } = msg as { width: number; height: number };
    return [width, height];
  });

beforeAll(async () => {
  Object.assign(globalThis, {
    ResizeObserver: class {
      constructor(run: () => void) {
        resized = run;
      }
      observe(): void {}
      disconnect(): void {}
    },
  });
  root = document.querySelector('#storybook-root') as HTMLElement;
  button = root.firstElementChild as HTMLElement;
  Range.prototype.getClientRects = () => [button.getBoundingClientRect()] as unknown as DOMRectList;
  const { servePage } = await import('../../src/ui/preview/embedded/frameSize');
  history.replaceState(null, '', '/iframe.html?id=a--one');
  servePage(page);
  await draw();
  withoutEmbed = sent.length;
  history.replaceState(null, '', '/iframe.html?id=a--one&embed=true');
  servePage(page);
});

beforeEach(() => {
  sent.length = 0;
  document.body.dataset['layout'] = 'centered';
  document.body.style.padding = '0px';
  document.body.style.margin = '0px';
  root.style.padding = '16px';
  lay(root, [100, 100, 112, 62]);
  lay(button, [116, 116, 79.5, 30]);
});

test('only an embedded story tells its size, to a page of any origin', async () => {
  expect(withoutEmbed).toBe(0);
  resized();
  await draw();
  expect(sent).toEqual([[{ type: 'soroe/story-size', id: 'a--one', width: 112, height: 62 }, '*']]);
});

test('the same size is told once, and a new one also between two draws', async () => {
  await draw();
  await draw();
  sent.length = 0;
  lay(button, [116, 116, 180, 30]);
  resized();
  resized();
  expect(sizes()).toEqual([[212, 62]]);
});

test('a window that only got higher asks for nothing: the page followed the size', async () => {
  await draw();
  sent.length = 0;
  const { innerHeight } = globalThis;
  Object.assign(globalThis, { innerHeight: innerHeight + 32 });
  lay(root, [100, 100, 112, 94]);
  resized();
  expect(sizes()).toEqual([]);
  // Something in the story grew after that
  resized();
  expect(sizes()).toEqual([[112, 94]]);
  Object.assign(globalThis, { innerHeight });
});

test('margins of the story, and what it draws next to its root, take room', async () => {
  button.style.margin = '0px 40px';
  const menu = document.createElement('menu');
  document.body.append(menu);
  lay(menu, [100, 150, 50, 200]);
  await draw();
  // 40 + 79.5 + 40 with 16 on each side; 150 to 350 with the 34 below the button
  expect(sizes()).toEqual([[192, 234]]);
  menu.remove();
  button.style.margin = '';
});

test('a story from the top of the page is as high as the page, with its padding below', async () => {
  document.body.dataset['layout'] = 'padded';
  document.body.style.padding = '16px';
  root.style.padding = '0px';
  lay(button, [16, 16, 79.5, 30]);
  // Where the flow ends (the mark that is put there): 10 under the button, its margin
  lay(HTMLElement.prototype, [16, 56, 0, 0]);
  await draw();
  Reflect.deleteProperty(HTMLElement.prototype, 'getBoundingClientRect');
  expect(sizes()).toEqual([[112, 72]]);
});
