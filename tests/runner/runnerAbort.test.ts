import { expect, test } from 'bun:test';

import { isAborted, unlessAborted } from '../../src/server/runner/runnerAbort';

test('a stopped run rejects at once, without waiting for the story on screen', async () => {
  const never = new Promise<string>(() => {});
  expect(await unlessAborted(Promise.resolve('done'), undefined)).toBe('done');

  const stop = new AbortController();
  expect(await unlessAborted(Promise.resolve('done'), stop.signal)).toBe('done');
  expect(isAborted(stop.signal)).toBe(false);
  const waiting = unlessAborted(never, stop.signal);
  stop.abort(new Error('stopped'));
  await expect(waiting).rejects.toThrow('stopped');
  expect(isAborted(stop.signal)).toBe(true);
  // stopped before the story started
  await expect(unlessAborted(never, stop.signal)).rejects.toThrow('stopped');
  expect(isAborted(undefined)).toBe(false);
});
