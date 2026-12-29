/** The kind of device that narrow.ts goes by, for the user agents that real browsers send. */
import { expect, test } from 'bun:test';

import { deviceOf } from '#ui';

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

test.each([
  [
    'phone',
    'iPhone',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    5,
  ],
  [
    'phone',
    'Android phone',
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
    5,
  ],
  [
    'tablet',
    'Android tablet',
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    5,
  ],
  ['tablet', 'iPad that says it is a Mac', MAC, 5],
  [
    'tablet',
    'iPad that says so',
    'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    5,
  ],
  ['desktop', 'Mac', MAC, 0],
  [
    'desktop',
    'Windows with a touch screen',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    10,
  ],
  [
    'desktop',
    'Linux with a touch screen',
    'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0',
    10,
  ],
  ['desktop', 'browser that names no device', 'Something/1.0', 0],
] as const)('%s: %s', (device, _name, userAgent, maxTouchPoints) => {
  expect(deviceOf({ userAgent, maxTouchPoints }).type).toBe(device);
});
