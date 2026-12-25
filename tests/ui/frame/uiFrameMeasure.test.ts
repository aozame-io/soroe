/** Following the height of a page that may run no scripts, as Safari and Firefox do it. */
import { expect, test } from 'bun:test';

import { watchHeight } from '../../../packages/ui/jsx/lib/frameMeasure';
import { flush, setupDom } from '../../dom';

setupDom();

test('the height arrives although the page itself is never given a frame', async () => {
  let height = 300;
  let tell = (): void => undefined;
  let watching = true;
  const asked: string[] = [];
  const page = {
    documentElement: {
      get scrollHeight() {
        return height;
      },
      getBoundingClientRect: () => ({ height, top: 0 }),
    },
    body: { getBoundingClientRect: () => ({ bottom: height }) },
    defaultView: {
      innerHeight: 150,
      getComputedStyle: () => ({ marginBottom: '0px' }),
      // Safari and Firefox take the call in a page without `allow-scripts`, and never make it
      requestAnimationFrame: () => asked.push('frame'),
      cancelAnimationFrame: () => undefined,
      ResizeObserver: class {
        constructor(onSize: () => void) {
          tell = onSize;
        }
        observe(): void {
          watching = true;
        }
        disconnect(): void {
          watching = false;
        }
      },
    },
  } as unknown as Document;
  const heights: number[] = [];
  const stop = watchHeight(page, (next) => {
    heights.push(next);
  });
  await flush(50);
  expect(heights).toEqual([300]);
  height = 480;
  tell();
  // Twice before the next frame is one measuring
  tell();
  await flush(50);
  expect(heights).toEqual([300, 480]);
  height = 500;
  tell();
  stop();
  await flush(50);
  expect(heights).toEqual([300, 480]);
  expect(watching).toBe(false);
  expect(asked).toEqual([]);
});
