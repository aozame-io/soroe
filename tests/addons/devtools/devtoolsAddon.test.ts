/** The devtools addon: the values it takes and the text of the console. */
import { describe, expect, mock, test } from 'bun:test';

import { watchConsole } from '../../../src/ui/addons/devtools/console';
import { type ConsoleMessage, renderingOf } from '../../../src/ui/addons/devtools/shared';
import { formatMessage } from '../../../src/ui/common/consoleText';
import { flush, setupDom } from '../../support/dom';
import { range } from '../../support/range';

setupDom('<div id="storybook-root"></div>');

test('renderingOf keeps known values only', () => {
  expect(renderingOf(undefined)).toEqual({});
  expect(
    renderingOf({ colorScheme: 'blue', contrast: 'more', animationSpeed: 0, media: 'tv' }),
  ).toEqual({ contrast: 'more', animationSpeed: 0 });
  expect(renderingOf({ animationSpeed: 1, reducedMotion: 'reduce', media: 'print' })).toEqual({
    reducedMotion: 'reduce',
    media: 'print',
  });
  expect(renderingOf({ animationSpeed: -1 })).toEqual({});
  expect(renderingOf({ browserZoom: 1.2, textScale: 1.25, textZoom: 1.3 })).toEqual({
    browserZoom: 1.2,
    textScale: 1.25,
    textZoom: 1.3,
  });
  // 100%, and what no browser offers
  expect(renderingOf({ browserZoom: 1, textScale: 0, textZoom: 50 })).toEqual({});
  expect(renderingOf({ browserZoom: '2' })).toEqual({});
});

describe('formatMessage', () => {
  test('fills in the directives; the rest follows', () => {
    expect(
      formatMessage(['%cHi %s, %d%% of %f %x', 'color: red', 'Ann', 5.7, '1.5', { a: 1 }]),
    ).toBe('Hi Ann, 5% of 1.5 %x {"a":1}');
    expect(formatMessage(['%s'])).toBe('%s');
  });

  test('objects, functions, collections and errors', () => {
    const named = (): void => undefined;
    expect(formatMessage([named, undefined, Number.NaN, true, 5n])).toBe(
      'ƒ named undefined NaN true 5n',
    );
    expect(formatMessage([new Set([1]), new Map([['a', 1]])])).toBe('Set [1] Map [["a",1]]');
    expect(formatMessage([{ text: 'x'.repeat(90) }])).toContain('\n');
    const error = new TypeError('broke');
    expect(formatMessage([error])).toContain('broke');
    error.stack = 'at a.js';
    expect(formatMessage([error])).toBe('TypeError: broke\nat a.js');
  });
});

test('watchConsole sends in batches, with uncaught errors, and still writes to the console', async () => {
  const originals = { ...console };
  const log = mock();
  // oxlint-disable-next-line no-console -- 横取りされる側の console.log を試す
  console.log = (...args: unknown[]) => {
    log(...args);
  };
  const sent: ConsoleMessage[][] = [];
  const watch = watchConsole((messages) => {
    sent.push(messages);
  });
  try {
    // oxlint-disable-next-line no-console -- 横取りされる側の console.log を試す
    console.log('a');
    globalThis.dispatchEvent(new ErrorEvent('error', { message: 'm', error: new Error('boom') }));
    globalThis.dispatchEvent(new Event('error'));
    globalThis.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'no' }));
    await flush(80);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.map((m) => `${m.level} ${m.text.split('\n')[0] ?? ''}`)).toEqual([
      'log a',
      'error Uncaught Error: boom',
      'error Uncaught (in promise) no',
    ]);
    expect(log).toHaveBeenCalledWith('a');
    range(0, 250).forEach((i) => {
      // oxlint-disable-next-line no-console -- 横取りされる側の console.log を試す
      console.log(i);
    });
    await flush(80);
    expect(sent[1]).toHaveLength(200);
    // oxlint-disable-next-line no-console -- 横取りされる側の console.log を試す
    console.log('dropped');
    watch.clear();
    await flush(80);
    expect(sent).toHaveLength(2);
  } finally {
    Object.assign(console, originals);
  }
});
