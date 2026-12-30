/** Which device a viewport is, and how the page becomes it: loaded again in the canvas, in place elsewhere. */
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import {
  type DeviceName,
  MINIMAL_VIEWPORTS,
  viewportDeviceName,
  viewportOptions,
} from '../../src/shared/viewport/options';
import { NAME_PREFIX, pageDevice } from '../../src/story/run/pageDevice';
import { createDevice } from '../../src/ui/preview/device';
import { DEVICE_VIEWPORTS, INITIAL_VIEWPORTS } from '../../src/viewport';
import { setupDom } from '../support/dom';

setupDom();

const setName = (name: string): boolean => Reflect.set(globalThis, 'name', name);
const nameOfWindow = (): unknown => Reflect.get(globalThis, 'name');
const platform = (): unknown => Reflect.get(navigator, 'platform');
const on = (value: string) => ({ viewport: { value, isRotated: false } });
const story = (options?: Record<string, unknown>, storyGlobals = {}) => ({
  storyGlobals,
  parameters: options === undefined ? {} : { viewport: { options } },
});

describe('the device of a viewport', () => {
  test.each<[string, DeviceName | undefined]>([
    ['iphone17', 'iphone'],
    ['ipadmini83', 'ipad'],
    ['pixel11', 'android'],
    ['galaxyzfold6open', 'android'],
    ['galaxytabs7', 'android-tablet'],
    ['surfacepro10', 'windows-tablet'],
    ['macbookair13', 'mac'],
    ['studiodisplay', 'mac'],
    ['laptophd', 'windows'],
    ['monitor4k', 'windows'],
    ['mobile1', undefined],
    ['desktop', undefined],
    ['390-700', undefined],
    ['responsive', undefined],
    ['nothing', undefined],
    ['toString', undefined],
  ])('%s: %s', (value, device) => {
    expect(viewportDeviceName(on(value), {})).toBe(device);
  });

  test('every real device has one, and what is only a size has none', () => {
    const all = [...Object.values(DEVICE_VIEWPORTS), ...Object.values(INITIAL_VIEWPORTS)];
    expect(all.filter((v) => v.device === undefined)).toEqual([]);
    expect(Object.values(MINIMAL_VIEWPORTS).filter((v) => 'device' in v)).toEqual([]);
  });

  test('a project’s own viewports only have a size, unless they name a device', () => {
    const size = { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' };
    const { parameters } = story({
      phone: size,
      iphone17: size,
      mine: { ...size, device: 'iphone' },
      wrong: { ...size, device: 'fridge' },
    });
    const of = (id: string) => viewportDeviceName(on(id), parameters);
    expect(['phone', 'iphone17', 'mine', 'wrong'].map((id) => of(id))).toEqual([
      undefined,
      undefined,
      'iphone',
      undefined,
    ]);
    // An unknown name does not take the viewport away
    expect(Object.keys(viewportOptions(parameters))).toHaveLength(4);
    const off = { viewport: { ...parameters.viewport, disable: true } };
    expect(viewportDeviceName(on('mine'), off)).toBeUndefined();
  });
});

describe('the page', () => {
  const reload = () => spyOn(location, 'reload').mockImplementation(() => undefined);
  let reloads: ReturnType<typeof reload>;
  beforeEach(() => {
    reloads = reload();
    globalThis.soroePageDevice = pageDevice(NAME_PREFIX);
  });
  afterEach(() => {
    globalThis.soroePageDevice?.show(undefined);
    globalThis.soroePageDevice = undefined;
    setName('');
    reloads.mockRestore();
  });

  test('in the canvas it is loaded again for another device, and only then', () => {
    const device = createDevice(true);
    expect(device.leaves(on('mobile1'), story())).toBe(false);
    expect(reloads).not.toHaveBeenCalled();
    expect(device.leaves(on('iphone17'), story())).toBe(true);
    expect(nameOfWindow()).toBe(`${NAME_PREFIX}iphone`);
    expect(reloads).toHaveBeenCalledTimes(1);
    // The page is still the last one until it is gone
    expect(navigator.userAgent).not.toMatch(/iPhone/u);

    globalThis.soroePageDevice = pageDevice(NAME_PREFIX);
    const next = createDevice(true);
    expect(next.leaves(on('iphone16'), story())).toBe(false);
    expect(next.leaves(on('iphone17'), story(undefined, on('ipad11')))).toBe(true);
    expect(nameOfWindow()).toBe(`${NAME_PREFIX}ipad`);
    // A docs page has no device
    expect(next.leaves()).toBe(true);
    expect(nameOfWindow()).toBe('');
    expect(reloads).toHaveBeenCalledTimes(3);
  });

  test('never loads again for what the first story might be', () => {
    createDevice(true).expect(on('iphone17'));
    expect(reloads).not.toHaveBeenCalled();
    expect(navigator.userAgent).not.toMatch(/iPhone/u);
  });

  test('elsewhere it changes in place, once what was drawn is taken down', () => {
    const agents: unknown[] = [];
    const takeDown = (): void => {
      agents.push(platform());
    };
    const device = createDevice(false, { viewport: { options: INITIAL_VIEWPORTS } });
    device.expect(on('iphone14'));
    expect(platform()).toBe('iPhone');
    expect(device.leaves(on('iphone14'), story(INITIAL_VIEWPORTS), takeDown)).toBe(false);
    expect(agents).toEqual([]);
    expect(device.leaves(on('pixel'), story(INITIAL_VIEWPORTS), takeDown)).toBe(false);
    expect(agents).toEqual(['iPhone']);
    expect(platform()).toBe('Linux armv81');
    device.leaves({}, story());
    expect(navigator.userAgent).toBe('happy-dom');
    expect(reloads).not.toHaveBeenCalled();
  });

  test('stays as it is on a page without the script', () => {
    globalThis.soroePageDevice = undefined;
    expect(createDevice(true).leaves(on('iphone17'), story())).toBe(false);
    expect(reloads).not.toHaveBeenCalled();
  });
});
