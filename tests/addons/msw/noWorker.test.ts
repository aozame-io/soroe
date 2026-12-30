/** The msw addon where the page can have no service worker: a sandboxed frame, and unit tests. */
import { afterEach, expect, mock, spyOn, test } from 'bun:test';

import { defaultSetup } from '../../../src/ui/addons/msw/annotations';

const start = mock(() => Promise.resolve(undefined));
await mock.module('msw/browser', () => ({ setupWorker: () => ({ start }) }));
const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
const own = Object.getOwnPropertyDescriptor(globalThis, 'location');

afterEach(() => {
  if (own === undefined) Reflect.deleteProperty(globalThis, 'location');
  else Object.defineProperty(globalThis, 'location', own);
  start.mockClear();
  warn.mockClear();
});

test('the preview page starts MSW all the same, and says what it cannot answer', async () => {
  Object.defineProperty(globalThis, 'location', {
    value: { pathname: '/ui/iframe.html' },
    configurable: true,
  });
  await defaultSetup();
  expect(start).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls.flat().join('')).toContain('reach the real network');
});

test('unit tests, which intercept `fetch` on purpose, are told nothing', async () => {
  await defaultSetup();
  expect(start).toHaveBeenCalledTimes(1);
  expect(warn).not.toHaveBeenCalled();
});
