/** The thread that a build starts on each core: texts in, vectors out. */
import { afterAll, expect, test } from 'bun:test';

import { DIMENSIONS } from '../../../packages/addon-semantic-search/src/encoder';

const original = globalThis.postMessage;
afterAll(() => {
  Object.assign(globalThis, { postMessage: original });
});

test('makes one vector for each text, the same one each time', async () => {
  const { promise, resolve } = Promise.withResolvers<unknown>();
  Object.assign(globalThis, { postMessage: resolve });
  await import('../../../packages/addon-semantic-search/src/embedWorker');
  globalThis.dispatchEvent(
    new MessageEvent('message', { data: ['a chart', 'sign in', 'a chart'] }),
  );
  const vectors = await promise;
  expect(vectors).toHaveLength(3);
  expect(vectors).toHaveProperty('0.length', DIMENSIONS);
  const [first, second, third] = vectors as Float32Array[];
  expect(third).toEqual(first as Float32Array);
  expect(second).not.toEqual(first as Float32Array);
}, 30_000);
