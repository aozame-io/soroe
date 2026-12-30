/**
 * Logging a call never breaks the component that made it: an argument with a property that throws
 * when it is read (a getter of a library, a revoked proxy) is logged as far as it can be read.
 */
import { expect, test } from 'bun:test';

import { actionLog, serializable } from '../../src/shared/channel/serialize';
import { setupDom } from '../support/dom';

setupDom();

const throwing = (): Record<string, unknown> => ({
  ok: 1,
  get bad(): never {
    throw new Error('not yet');
  },
  after: 'x',
});

test('a property that throws is marked, and the rest is kept', () => {
  expect(serializable(throwing())).toEqual({ ok: 1, bad: '[Throws]', after: 'x' });
  expect(serializable([throwing()])).toEqual([{ ok: 1, bad: '[Throws]', after: 'x' }]);
});

test('a revoked proxy is logged as something that cannot be read', () => {
  const { proxy, revoke } = Proxy.revocable({ a: 1 }, {});
  revoke();
  expect(actionLog([proxy, 'next']).args).toEqual(['[Throws]', 'next']);
});

test('the bytes of a file are logged up to the limit, without a list of all their keys', () => {
  const bytes = new Uint8Array(8_000_000).fill(7);
  const started = performance.now();
  expect(Object.keys(serializable(bytes) as object)).toHaveLength(100);
  expect(performance.now() - started).toBeLessThan(200);
  expect(serializable(new Uint8Array([1, 2]))).toEqual({ 0: 1, 1: 2 });
  expect(serializable(new DataView(new ArrayBuffer(4)))).toEqual({});
});
