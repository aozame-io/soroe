/** Pictures and printing around what only a browser does, which is stood in for here; `pngBrowser.test.ts` has the real one. */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { drawPng } from '../src/draw/png';
import { readDrawio } from '../src/file/read';
import type { Diagram } from '../src/model';
import { printDiagram, printed } from '../src/printing';
import { cells, fileOf, vertex } from './samples';

setupDom();
const box = cells(vertex('a', 'One', '', 'x="0" y="0" width="120" height="80"'));
let two: Diagram;
/** The widest canvas that the browser draws on. */
let widest = 10_000;
let hasContext = true;
let blob: Blob | null = null;
const filled: number[] = [];

beforeEach(async () => {
  two = await readDrawio(fileOf(box, box));
  widest = 10_000;
  hasContext = true;
  blob = new Blob(['picture']);
  filled.length = 0;
  HTMLCanvasElement.prototype.getContext = function context(this: HTMLCanvasElement) {
    if (!hasContext) return null;
    return {
      canvas: this,
      fillRect: () => undefined,
      clearRect: () => undefined,
      measureText: (text: string) => ({ width: text.length * 7 }),
      drawImage: (_image: unknown, _x: number, _y: number, width: number) => filled.push(width),
      getImageData: () => ({ data: [0, 0, 0, this.width <= widest ? 255 : 0] }),
    };
  } as unknown as HTMLCanvasElement['getContext'];
  HTMLCanvasElement.prototype.toBlob = (done) => done(blob);
  HTMLImageElement.prototype.decode = () => Promise.resolve();
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', {
    configurable: true,
    value: 140,
  });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', {
    configurable: true,
    value: 100,
  });
  URL.createObjectURL = () => 'blob:1';
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => {
  document.body.replaceChildren();
});

test('a picture has two pixels for each one of the drawing', async () => {
  const picture = await drawPng(two);
  expect(await picture.text()).toBe('picture');
  await drawPng(two, { scale: 3 });
  expect(filled).toEqual([280, 420]);
});
test('a browser that draws no canvas of that size gets a smaller one', async () => {
  widest = 200;
  await drawPng(two);
  expect(filled).toEqual([187]);
});
test('a picture that cannot be made is an error, not an empty file', async () => {
  blob = null;
  await expect(drawPng(two)).rejects.toThrow('the picture could not be made');
  hasContext = false;
  await expect(drawPng(two)).rejects.toThrow('this browser draws no pictures');
});

test('each page is printed on a sheet of its size', () => {
  const text = printed(two, 'A <plan>');
  expect(text).toContain('<title>A &lt;plan&gt;</title>');
  expect(text).toContain('@page p1{size:');
  expect(text.split('<svg')).toHaveLength(3);
});
test('the frame for printing is gone when the window for printing is closed', async () => {
  printDiagram(two, 'plan');
  const frame = document.querySelector('iframe');
  const view = Object.assign(new EventTarget(), { asked: 0, print: () => undefined });
  view.print = () => {
    view.asked += 1;
    return undefined;
  };
  Object.defineProperty(frame, 'contentWindow', { value: view });
  frame?.dispatchEvent(new Event('load'));
  expect(view.asked).toBe(1);
  expect(document.querySelector('iframe')).not.toBeNull();
  view.dispatchEvent(new Event('afterprint'));
  await flush();
  expect(document.querySelector('iframe')).toBeNull();
});
