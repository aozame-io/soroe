/** The devtools addon: media query rewriting, console text and contrast and the CSS variables of an element. */
import { describe, expect, mock, test } from 'bun:test';

import { watchConsole } from '../../../src/addons/devtools/console';
import { contrastOf, contrastRatio, levelOf, over } from '../../../src/addons/devtools/contrast';
import { emulateQuery } from '../../../src/addons/devtools/mediaQuery';
import { type ConsoleMessage, renderingOf } from '../../../src/addons/devtools/shared';
import { absoluteSelector, variablesOf } from '../../../src/addons/devtools/variables';
import { formatMessage } from '../../../src/client/consoleText';
import { flush, setupDom } from '../../dom';

setupDom('<div id="storybook-root"></div>');

describe('emulateQuery', () => {
  const ALWAYS = '(min-width: 0px)';
  const NEVER = '(max-width: -1px)';

  test('answers for the emulated preferences and leaves the others alone', () => {
    const dark = { colorScheme: 'dark' } as const;
    expect(emulateQuery('(prefers-color-scheme: dark)', dark)).toBe(ALWAYS);
    expect(emulateQuery('(PREFERS-COLOR-SCHEME:light) and (width > 1px)', dark)).toBe(
      `${NEVER} and (width > 1px)`,
    );
    expect(emulateQuery('(prefers-reduced-motion: reduce)', dark)).toBe(
      '(prefers-reduced-motion: reduce)',
    );
    expect(emulateQuery('(prefers-reduced-motion)', { reducedMotion: 'reduce' })).toBe(ALWAYS);
    expect(emulateQuery('(prefers-contrast: less)', { contrast: 'more' })).toBe(NEVER);
  });

  test('font-relative widths follow the browser font size', () => {
    const large = { textScale: 1.25 };
    expect(emulateQuery('(min-width: 40em) and (width < 80.5rem)', large)).toBe(
      '(min-width: 50em) and (width < 100.625rem)',
    );
    expect(emulateQuery('(min-width: 640px)', large)).toBe('(min-width: 640px)');
    expect(emulateQuery('(min-width: 40em)', { textZoom: 1.3 })).toBe('(min-width: 40em)');
  });

  test('print swaps the media types, but not words inside conditions', () => {
    const print = { media: 'print' } as const;
    expect(emulateQuery('print', print)).toBe('screen');
    expect(emulateQuery('only screen and (min-width: 1px), not print', print)).toBe(
      'only print and (min-width: 1px), not screen',
    );
    expect(emulateQuery('all and (display-mode: fullscreen)', print)).toBe(
      'all and (display-mode: fullscreen)',
    );
    expect(emulateQuery('print', {})).toBe('print');
  });
});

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

describe('contrast', () => {
  test('ratio, blending and WCAG levels', () => {
    expect(contrastRatio([0, 0, 0, 1], [255, 255, 255, 1])).toBeCloseTo(21);
    expect(over([0, 0, 0, 0.5], [255, 255, 255, 1])).toEqual([127.5, 127.5, 127.5, 1]);
    expect([levelOf(7, 16, 400), levelOf(4.5, 16, 400), levelOf(4.4, 16, 400)]).toEqual([
      'AAA',
      'AA',
      undefined,
    ]);
    expect([levelOf(4.5, 24, 400), levelOf(3, 19, 700), levelOf(3, 19, 400)]).toEqual([
      'AAA',
      'AA',
      undefined,
    ]);
  });

  test('of an element: through transparent ancestors; unknown over an image', () => {
    const colors: Record<string, number[]> = {
      black: [0, 0, 0, 255],
      white: [255, 255, 255, 255],
      none: [0, 0, 0, 0],
    };
    let style = 'none';
    HTMLCanvasElement.prototype.getContext = (() => ({
      clearRect: () => undefined,
      fillRect: () => undefined,
      set fillStyle(value: string) {
        style = value;
      },
      getImageData: () => ({ data: colors[style] ?? colors['none'] }),
    })) as unknown as HTMLCanvasElement['getContext'];
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).innerHTML =
      '<p style="color: black; background-color: none; background-image: none; opacity: 1">Hi</p><b></b>';
    host.style.cssText = 'background-color: white; background-image: none; opacity: 1';
    document.body.append(host);
    const [p, empty] = host.shadowRoot?.children ?? [];
    if (!(p instanceof HTMLElement) || empty === undefined) throw new Error('no elements');
    expect(contrastOf(empty, 'white')).toBeUndefined();
    expect(contrastOf(p, 'black')).toEqual({ ratio: 21, level: 'AAA' });
    host.style.backgroundImage = 'url(a.png)';
    expect(contrastOf(p, 'white')).toBeUndefined();
    host.remove();
  });
});

test('variablesOf: variables of the rules that match, with their values', () => {
  expect(absoluteSelector('&:hover', '.a, .b')).toBe(':is(.a, .b):hover');
  expect(absoluteSelector('.icon', '.a')).toBe(':is(.a) :is(.icon)');
  document.head.innerHTML = `<style>
    #v { --brand: red; --pad: 4px; --tw-x: 1; --alias: var(--not-used); --mono: x; --wide: 1px }
    .v { color: var(--brand); margin: var(--tw-x) var(--missing) }
    .other { color: var(--mono) }
    @media (min-width: 1px) { .v { padding: var(--pad) } }
    @media (max-width: 1px) { .v { width: var(--wide) } }
  </style>`;
  const el = document.createElement('p');
  Object.assign(el, { id: 'v', className: 'v' });
  el.setAttribute('style', 'font-family: var(--mono)');
  document.body.append(el);
  const media = (query: string) => ({ matches: query.includes('min-width') });
  expect(variablesOf(el, media).map((v) => `${v.name}=${v.value}`)).toEqual([
    '--brand=red',
    '--pad=4px',
    '--mono=x',
  ]);
  expect(variablesOf(document.createElement('p'), media)).toEqual([]);
  el.remove();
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
    // oxlint-disable-next-line no-console -- 横取りされる側の console.log を試す
    for (let i = 0; i < 250; i += 1) console.log(i);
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
