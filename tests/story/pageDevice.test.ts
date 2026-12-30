/** What a page says about its browser while it is shown as another device, and that nothing is left of it afterwards. */
import { afterEach, describe, expect, test } from 'bun:test';

import { PAGE_DEVICE } from '../../src/server/build/iframe';
import type { DeviceName } from '../../src/shared/viewport/options';
import { NAME_PREFIX, pageDevice, type PageDevice } from '../../src/story/run/pageDevice';
import { setupDom } from '../support/dom';

setupDom('', { device: { prefersColorScheme: 'light' } });

let page: PageDevice | undefined;
const start = (): PageDevice => {
  page = pageDevice(NAME_PREFIX);
  return page;
};
const NAMES = ['userAgent', 'appVersion', 'platform', 'vendor', 'maxTouchPoints'] as const;
const says = (): unknown[] => [
  ...NAMES.map((name): unknown => Reflect.get(navigator, name)),
  'userAgentData' in navigator,
];
const setName = (name: string): boolean => Reflect.set(globalThis, 'name', name);
const platformNow = (): unknown => Reflect.get(navigator, 'platform');
const matches = (query: string): boolean => matchMedia(query).matches;

afterEach(() => {
  page?.show(undefined);
  setName('');
  globalThis.soroePageDevice = undefined;
  Reflect.deleteProperty(globalThis, 'isSecureContext');
});

const TOUCH = [
  '(pointer: coarse)',
  '(any-pointer:coarse)',
  '( hover : none )',
  '(any-hover: none)',
];
const MOUSE = ['(pointer: fine)', '(any-pointer: fine)', '(hover: hover)', '(HOVER)'];

describe('a page shown as a device', () => {
  test.each<[DeviceName, RegExp, string, number, boolean]>([
    ['iphone', /\(iPhone;.*Mobile.*Safari/u, 'iPhone', 5, true],
    ['ipad', /\(Macintosh;.*Version\/.*Safari/u, 'MacIntel', 5, true],
    ['android', /Android.*Chrome\/.* Mobile Safari/u, 'Linux armv81', 5, true],
    ['android-tablet', /Android.*Chrome\/\S* Safari/u, 'Linux armv81', 5, true],
    ['mac', /\(Macintosh;.*Chrome\/\S* Safari/u, 'MacIntel', 0, false],
    ['windows', /\(Windows NT.*Chrome\/\S* Safari/u, 'Win32', 0, false],
    ['windows-tablet', /\(Windows NT.*Chrome\/\S* Safari/u, 'Win32', 10, true],
  ])('%s', (device, agent, platform, fingers, touch) => {
    start().show(device);
    expect(navigator.userAgent).toMatch(agent);
    expect(`Mozilla/${navigator.appVersion}`).toBe(navigator.userAgent);
    expect(platformNow()).toBe(platform);
    expect(navigator.maxTouchPoints).toBe(fingers);
    expect(TOUCH.map((q) => matches(q))).toEqual(TOUCH.map(() => touch));
    expect(MOUSE.map((q) => matches(q))).toEqual(MOUSE.map(() => !touch));
    expect(matches('(pointer)')).toBe(true);
    expect(matches('(pointer: none)')).toBe(false);
  });

  test('puts everything back, whatever was shown in between', () => {
    const before = says();
    const p = start();
    p.show('iphone');
    p.show('windows');
    p.show('android');
    expect(says()).not.toEqual(before);
    p.show(undefined);
    expect(p.shown).toBeUndefined();
    expect(says()).toEqual(before);
    expect(Object.keys(navigator)).toEqual([]);
  });

  test('changes nothing as long as no device was asked for', () => {
    const [before, query] = [says(), matchMedia];
    start().show(undefined);
    expect(says()).toEqual(before);
    expect(matchMedia).toBe(query);
  });

  test('a list of media queries keeps the text that was asked, and the rest of its query', () => {
    start().show('iphone');
    const { matches: isMatch, media } = matchMedia('(pointer: coarse) and (max-width: 1px)');
    expect(isMatch).toBe(false);
    expect(media).toBe('(pointer: coarse) and (max-width: 1px)');
    expect(matches('(pointer: coarse) and (min-width: 1px)')).toBe(true);
  });

  test('has `userAgentData` where Chrome has it: on a secure page, and not on an iPhone', async () => {
    const p = start();
    p.show('android');
    expect('userAgentData' in navigator).toBe(false);
    p.show(undefined);
    Object.defineProperty(globalThis, 'isSecureContext', { value: true, configurable: true });
    p.show('android');
    const data = Reflect.get(navigator, 'userAgentData') as {
      mobile: boolean;
      platform: string;
      getHighEntropyValues: (hints: string[]) => Promise<Record<string, unknown>>;
    };
    expect([data.mobile, data.platform]).toEqual([true, 'Android']);
    expect(JSON.stringify(data)).toMatch(/"mobile":true,"platform":"Android"\}$/u);
    const more = await data.getHighEntropyValues(['platformVersion', 'unknown']);
    expect(Object.keys(more).toSorted()).toEqual([
      'brands',
      'mobile',
      'platform',
      'platformVersion',
    ]);
    p.show('iphone');
    expect('userAgentData' in navigator).toBe(false);
  });

  test('a story that sets a property of `navigator` itself still wins', () => {
    start().show('iphone');
    Object.defineProperty(navigator, 'userAgent', { value: 'mine', configurable: true });
    expect(navigator.userAgent).toBe('mine');
    Reflect.deleteProperty(navigator, 'userAgent');
    expect(navigator.userAgent).toMatch(/iPhone/u);
  });

  test('starts as the device in the name of the window, and only as one there is', () => {
    setName(`${NAME_PREFIX}ipad`);
    expect(start().shown).toBe('ipad');
    page?.show(undefined);
    setName(`${NAME_PREFIX}toString`);
    expect(start().shown).toBeUndefined();
    setName('ipad');
    expect(start().shown).toBeUndefined();
  });

  test('works as the text that is written into the page', () => {
    // oxlint-disable-next-line no-new-func, typescript/no-implied-eval -- as the browser runs the script of iframe.html
    const run = new Function(PAGE_DEVICE) as () => void;
    run();
    page = globalThis.soroePageDevice;
    page?.show('iphone');
    expect(platformNow()).toBe('iPhone');
  });
});
