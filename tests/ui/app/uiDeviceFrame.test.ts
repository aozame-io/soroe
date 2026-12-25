/** The device drawn around a picture or a part of an app, and how the user turns it. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { DeviceAngle, DeviceFrameProps } from '../../../packages/ui/jsx/index';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const children = jsx('p', { children: 'Hello' });
const show = (props: Omit<DeviceFrameProps, 'children'>): void =>
  draw(ui.DeviceFrame, { ...props, children });
const outer = (): HTMLElement => {
  const el = one('[data-device]').closest<HTMLElement>('[class*="device-frame"]');
  if (el === null) throw new Error('no device');
  return el;
};
const screen = (): HTMLElement => {
  const el = one('p').parentElement;
  if (el === null) throw new Error('no screen');
  return el;
};
const sizeOf = ({ style }: HTMLElement): string[] => [style.width, style.height];

describe('the list of devices', () => {
  test('has each id once, in the order of its groups, and every one can be drawn', () => {
    const ids = ui.devices.map(({ id }) => id);
    expect(ids.length).toBe(83);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = ui.devices.map(({ group }) => group).filter((g, i, list) => g !== list[i - 1]);
    expect(new Set(groups).size).toBe(groups.length);
    for (const { id, kind, width, height } of ui.devices) {
      show({ device: id });
      expect(one('[data-device]').dataset['device']).toBe(kind);
      expect(sizeOf(screen())).toEqual([`${String(width)}px`, `${String(height)}px`]);
    }
  });
  test('an id that is not in it is said', () => {
    const device = 'iphone1' as 'iphone17';
    expect(() => show({ device })).toThrow('no device "iphone1"');
  });
});

describe('the frame', () => {
  test('the screen keeps the size of the real one, whatever the width of the drawing', () => {
    show({ device: 'iphone17', width: 200 });
    expect(outer().style.width).toBe('200px');
    expect(sizeOf(screen())).toEqual(['402px', '874px']);
    // The body around the screen: 16 on each side, the camera's strip above
    expect(outer().style.aspectRatio).toBe('434 / 954');
    expect(one('svg').getAttribute('aria-hidden')).toBe('true');
  });
  test('without a width it is as wide as the device', () => {
    show({ device: 'iphone17' });
    expect(outer().style.width).toBe('434px');
  });
  test('a phone and a tablet lie on their side, a laptop and a monitor do not', () => {
    show({ device: 'iphone17', landscape: true });
    expect(sizeOf(screen())).toEqual(['874px', '402px']);
    show({ device: 'macbookair13', landscape: true });
    expect(sizeOf(screen())).toEqual(['1470px', '956px']);
  });
  test('a device of one’s own is drawn by its kind, else by its size', () => {
    const kindOf = (device: { width: number; height: number; kind?: 'notch' }): unknown => {
      show({ device });
      return one('[data-device]').dataset['device'];
    };
    expect(kindOf({ width: 390, height: 800 })).toBe('punch');
    expect(kindOf({ width: 390, height: 800, kind: 'notch' })).toBe('notch');
    expect(kindOf({ width: 1920, height: 1080 })).toBe('monitor');
  });
  test('the background goes on beside the camera', () => {
    show({ device: 'pixel11', background: 'rebeccapurple' });
    expect(one('path').getAttribute('fill')).toBe('rebeccapurple');
    expect(screen().style.background).toContain('rebeccapurple');
  });
  test('from the front there is no transform; from a side there is, with the edge', () => {
    const turned = (): string => screen().parentElement?.style.transform ?? '';
    show({ device: 'pixel11' });
    expect(turned()).toBe('');
    const flat = all('div').length;
    show({ device: 'pixel11', angle: 'left' });
    expect(turned()).toContain('rotateX(0deg) rotateY(40deg)');
    expect(all('div').length).toBeGreaterThan(flat);
    show({ device: 'pixel11', angle: { x: 5, y: -10 } });
    expect(turned()).toContain('rotateX(5deg) rotateY(-10deg)');
  });
});

describe('turned by the user', () => {
  const start = { x: 0, y: 20 };
  const turnable = async (
    onAngle = mock<(angle: DeviceAngle) => void>(),
  ): Promise<typeof onAngle> => {
    show({ device: 'iphone17', angle: start, onAngle });
    await flush(60);
    return onAngle;
  };
  const pad = (): HTMLElement => one('[role="slider"]');
  const pointer = (type: string, at: Partial<PointerEventInit & { button: number }>): void => {
    const init = { button: 0, pointerId: 1, clientX: 0, clientY: 0, ...at };
    pad().dispatchEvent(Object.assign(new Event(type, { bubbles: true }), init));
  };
  const key = (name: string, init: KeyboardEventInit = {}): boolean =>
    pad().dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }),
    );

  test('only when it is asked for', () => {
    show({ device: 'iphone17', angle: start });
    expect(all('[role="slider"]')).toEqual([]);
  });

  test('its name says which device, and its text how far it is turned', async () => {
    await turnable();
    expect(pad().getAttribute('aria-label')).toBe('Turn iPhone 17');
    expect(pad().getAttribute('aria-valuetext')).toBe('Turned 20°, tipped 0°');
    show({ device: { width: 400, height: 800 }, onAngle: mock<(angle: DeviceAngle) => void>() });
    expect(pad().getAttribute('aria-label')).toBe('Turn the device');
  });

  test.each([
    ['ja', 'iPhone 17の向きを変える', '端末の向きを変える', '左右に 20°、上下に -5°'],
    ['zh-Hans', '转动iPhone 17', '转动设备', '左右 20°，上下 -5°'],
  ] as const)('in %s it says the same', async (locale, named, unnamed, text) => {
    const said = async (device: DeviceFrameProps['device']): Promise<(string | null)[]> => {
      const onAngle = mock<(angle: DeviceAngle) => void>();
      const frame = jsx(ui.DeviceFrame, { device, angle: { x: -5, y: 20 }, onAngle, children });
      draw(ui.UiProvider, { locale, words: { ja: ui.ja, 'zh-Hans': ui.zhHans }, children: frame });
      await flush(60);
      return ['aria-label', 'aria-valuetext'].map((name) => pad().getAttribute(name));
    };
    expect(await said('iphone17')).toEqual([named, text]);
    expect(await said({ width: 400, height: 800 })).toEqual([unnamed, text]);
  });

  test('a drag turns it from where it was, until the pointer is lifted', async () => {
    const onAngle = await turnable();
    pointer('pointermove', { clientX: 50 });
    expect(onAngle).not.toHaveBeenCalled();
    pointer('pointerdown', { clientX: 100, clientY: 100 });
    pointer('pointermove', { clientX: 150, clientY: 75 });
    expect(onAngle).toHaveBeenLastCalledWith({ x: 10, y: 40 });
    // Another finger does not count
    pointer('pointermove', { clientX: 900, pointerId: 2 });
    pointer('pointerup', { pointerId: 2 });
    pointer('pointermove', { clientX: 100, clientY: 100 });
    expect(onAngle).toHaveBeenLastCalledWith(start);
    pointer('pointerup', {});
    pointer('pointermove', { clientX: 300 });
    expect(onAngle).toHaveBeenCalledTimes(2);
  });

  test('a drag calls the function that was given last', async () => {
    const before = await turnable();
    pointer('pointerdown', {});
    const after = await turnable();
    pointer('pointermove', { clientX: 25 });
    expect(before).not.toHaveBeenCalled();
    expect(after).toHaveBeenLastCalledWith({ x: 0, y: 30 });
  });

  test('another button of the mouse does nothing', async () => {
    const onAngle = await turnable();
    pointer('pointerdown', { button: 2 });
    pointer('pointermove', { clientX: 25 });
    expect(onAngle).not.toHaveBeenCalled();
  });

  test('the arrow keys turn it, with Shift further; Home and a double click show the front', async () => {
    const onAngle = await turnable();
    const after = (name: string, init?: KeyboardEventInit): unknown => {
      expect(key(name, init)).toBe(false);
      return onAngle.mock.lastCall?.[0];
    };
    expect(after('ArrowRight')).toEqual({ x: 0, y: 25 });
    expect(after('ArrowLeft', { shiftKey: true })).toEqual({ x: 0, y: 5 });
    expect(after('ArrowUp')).toEqual({ x: 5, y: 20 });
    expect(after('ArrowDown')).toEqual({ x: -5, y: 20 });
    expect(after('Home')).toEqual({ x: 0, y: 0 });
    onAngle.mockClear();
    pad().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(onAngle).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  test('other keys, and those of the browser, are left alone', async () => {
    const onAngle = await turnable();
    expect(key('a')).toBe(true);
    expect(key('ArrowLeft', { altKey: true })).toBe(true);
    expect(onAngle).not.toHaveBeenCalled();
  });
});
