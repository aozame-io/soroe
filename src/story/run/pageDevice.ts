/**
 * What the page says about the browser it is in (`navigator`, `matchMedia('(pointer: coarse)')`), so that
 * a component which tells an iPhone from a computer can be seen as it is there. Only what a page can
 * change for itself: the engine, the styles' own media queries and the requests stay as they are.
 */

import type { DeviceName } from '../../shared/viewport/options';

export type PageDevice = {
  /** `undefined`: the browser speaks for itself. */
  readonly shown: DeviceName | undefined;
  show: (device: DeviceName | undefined) => void;
};

declare global {
  /** Put there by `iframe.html` (src/server/build/iframe.ts). */
  var soroePageDevice: PageDevice | undefined;
}

/**
 * In front of the device's name in `window.name`, which is what a page keeps when it is loaded again:
 * each iframe has its own, and routers leave it alone (unlike `history.state`).
 */
export const NAME_PREFIX = 'soroe-device:';

/**
 * Starts as the device in `window.name`, if there is one. This function is written into `iframe.html`
 * as text, to run before every module of the page: **it can use nothing from outside of itself.**
 */
export function pageDevice(prefix: string): PageDevice {
  type Device = {
    userAgent: string;
    platform: string;
    vendor: string;
    maxTouchPoints: number;
    /** `navigator.userAgentData`, which only Chrome has: the system and its version. */
    system?: [name: string, version: string, mobile: boolean];
  };

  const { navigator } = globalThis;
  let { matchMedia } = globalThis;
  const proto: object = Reflect.getPrototypeOf(navigator) ?? navigator;
  const { userAgent: ownAgent } = navigator;
  const ownData: unknown = Reflect.get(navigator, 'userAgentData');
  // The version that the browser has, so that it does not grow old here
  const version = /Chrome\/(?<n>\d+)/u.exec(ownAgent)?.groups?.['n'] ?? '161';

  // The versions of the systems have stood still in all browsers for years, only Safari's own goes on
  const safariVersion = '27.2';
  const safari = (system: string, build: string): string =>
    `Mozilla/5.0 (${system}) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${safariVersion} ${build}`;
  const chrome = (system: string, mobile = false): string =>
    `Mozilla/5.0 (${system}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 ${mobile ? 'Mobile ' : ''}Safari/537.36`;
  const apple = { vendor: 'Apple Computer, Inc.', maxTouchPoints: 5 };
  const google = { vendor: 'Google Inc.', maxTouchPoints: 0 };
  const mac = 'Macintosh; Intel Mac OS X 10_15_7';
  const android = { ...google, platform: 'Linux armv81', maxTouchPoints: 5 };
  const windows: Device = {
    ...google,
    userAgent: chrome('Windows NT 10.0; Win64; x64'),
    platform: 'Win32',
    system: ['Windows', '19.0.0', false],
  };
  const devices: Record<DeviceName, Device> = {
    iphone: {
      ...apple,
      userAgent: safari('iPhone; CPU iPhone OS 18_7 like Mac OS X', 'Mobile/15E148 Safari/604.1'),
      platform: 'iPhone',
    },
    // Says that it is a Mac, as every iPad does unless a site asks for its mobile page
    ipad: { ...apple, userAgent: safari(mac, 'Safari/605.1.15'), platform: 'MacIntel' },
    android: {
      ...android,
      userAgent: chrome('Linux; Android 10; K', true),
      system: ['Android', '16.0.0', true],
    },
    'android-tablet': {
      ...android,
      userAgent: chrome('Linux; Android 10; K'),
      system: ['Android', '16.0.0', false],
    },
    mac: {
      ...google,
      userAgent: chrome(mac),
      platform: 'MacIntel',
      system: ['macOS', '26.0.0', false],
    },
    windows,
    'windows-tablet': { ...windows, maxTouchPoints: 10 },
  };

  /** `navigator.userAgentData` */
  const dataOf = ([platform, platformVersion, mobile]: NonNullable<Device['system']>): object => {
    const ownBrands: unknown =
      typeof ownData === 'object' && ownData !== null ? Reflect.get(ownData, 'brands') : undefined;
    const brands = ownBrands ?? [
      { brand: 'Google Chrome', version },
      { brand: 'Chromium', version },
      { brand: 'Not/A)Brand', version: '8' },
    ];
    const low = { brands, mobile, platform };
    const more: Record<string, unknown> = {
      architecture: '',
      bitness: '',
      fullVersionList: brands,
      model: '',
      platformVersion,
      uaFullVersion: `${version}.0.0.0`,
      wow64: false,
    };
    return {
      ...low,
      toJSON: () => low,
      getHighEntropyValues: (hints: string[]) =>
        Promise.resolve({
          ...low,
          ...Object.fromEntries(hints.filter((h) => h in more).map((h) => [h, more[h]])),
        }),
    };
  };

  /** What `navigator` had before, by the names that were changed. */
  const before = new Map<string, PropertyDescriptor | undefined>();
  /** On the prototype, where they are: a story that sets one on `navigator` itself still wins. */
  const set = (name: string, value: unknown): void => {
    if (!before.has(name)) before.set(name, Reflect.getOwnPropertyDescriptor(proto, name));
    // Safari has no such thing, and code asks for `'userAgentData' in navigator`
    if (value === undefined) Reflect.deleteProperty(proto, name);
    else
      Reflect.defineProperty(proto, name, {
        configurable: true,
        enumerable: true,
        get: () => value,
      });
  };

  let shown: DeviceName | undefined;
  /** `matchMedia` comes here first. */
  let isAsked = false;
  /** Whether the main way to point is a finger. */
  let touch = false;
  const answers = (feature: string, value: string | undefined): boolean => {
    if (value === undefined) return feature === 'pointer' || !touch;
    return (
      value.toLowerCase() ===
      (feature === 'pointer' ? (touch ? 'coarse' : 'fine') : touch ? 'none' : 'hover')
    );
  };
  /** Puts what always or never holds in the place of what asks for the pointer. */
  const asked = (query: string): string =>
    query.replaceAll(
      /\(\s*(?:any-)?(?<feature>pointer|hover)\s*(?::\s*(?<value>[a-z]+)\s*)?\)/giu,
      (_whole, feature: string, value: string | undefined) =>
        answers(feature.toLowerCase(), value) ? '(min-width: 0px)' : '(max-width: -1px)',
    );
  const match = (query: string): MediaQueryList => {
    const own = matchMedia.call(globalThis, query);
    const next = shown === undefined ? query : asked(query);
    if (next === query) return own;
    const list = matchMedia.call(globalThis, next);
    Object.defineProperty(list, 'media', { value: own.media });
    return list;
  };

  const show = (device: DeviceName | undefined): void => {
    if (device === shown) return;
    shown = device;
    before.forEach((descriptor, name) => {
      if (descriptor === undefined) Reflect.deleteProperty(proto, name);
      else Reflect.defineProperty(proto, name, descriptor);
    });
    before.clear();
    if (device === undefined) return;
    const { system, ...values } = devices[device];
    touch = values.maxTouchPoints > 0;
    Object.entries(values).forEach(([name, value]) => {
      set(name, value);
    });
    set('appVersion', values.userAgent.replace('Mozilla/', ''));
    set(
      'userAgentData',
      system !== undefined && globalThis.isSecureContext ? dataOf(system) : undefined,
    );
    if (isAsked) return;
    // Stays from here on, and passes everything on while no device is shown: others may wrap it
    isAsked = true;
    ({ matchMedia } = globalThis);
    globalThis.matchMedia = match;
  };

  const name: unknown = Reflect.get(globalThis, 'name');
  const asDevice =
    typeof name === 'string' && name.startsWith(prefix) ? name.slice(prefix.length) : '';
  const isDevice = (value: string): value is DeviceName => Object.hasOwn(devices, value);
  if (isDevice(asDevice)) show(asDevice);
  return {
    get shown() {
      return shown;
    },
    show,
  };
}
