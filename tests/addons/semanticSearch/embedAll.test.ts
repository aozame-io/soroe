/** Several workers share the texts of a build. Here without the model: what a worker says is made up. */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import { embedAll } from '../../../packages/addon-semantic-search/src/embedAll';

const RealWorker = globalThis.Worker;
let made: FakeWorker[] = [];
let fails = false;

class FakeWorker extends EventTarget {
  isOver = false;
  constructor() {
    super();
    made.push(this);
  }
  postMessage(texts: string[]): void {
    queueMicrotask(() => {
      this.dispatchEvent(
        fails && made.indexOf(this) === 1
          ? new ErrorEvent('error', { message: 'no model' })
          : new MessageEvent('message', {
              data: texts.map((text) => Float32Array.of(Number(text))),
            }),
      );
    });
  }
  terminate(): void {
    this.isOver = true;
  }
}

beforeEach(() => {
  made = [];
  fails = false;
  Object.assign(globalThis, { Worker: FakeWorker });
  Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: 4 });
});
afterEach(() => {
  Object.assign(globalThis, { Worker: RealWorker });
  Reflect.deleteProperty(navigator, 'hardwareConcurrency');
});

const texts = (count: number): string[] => Array.from({ length: count }, (_, i) => String(i));

test.each([
  [0, 0],
  [1, 1],
  [40, 1],
  [41, 2],
  [500, 4],
])('%d texts come back in their order, from %d workers', async (count, workers) => {
  const vectors = await embedAll(texts(count));
  expect(vectors.map(([value]) => String(value))).toEqual(texts(count));
  expect(made.map(({ isOver }) => isOver)).toEqual(Array.from({ length: workers }, () => true));
});

test('a worker that fails ends the build with its words, instead of keeping it waiting', async () => {
  fails = true;
  const error = await embedAll(texts(100)).then(
    () => undefined,
    (error_: unknown) => error_,
  );
  expect(error).toEqual(new Error('no model'));
  expect(made[1]?.isOver).toBe(true);
});
