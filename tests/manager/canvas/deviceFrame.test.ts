/** Which device is drawn around a viewport, how much room it takes, and that it can be seen whole. */
import { describe, expect, test } from 'bun:test';

import type { DeviceShape } from '../../../packages/ui/src/deviceShape';
import { viewportSize } from '../../../src/client/addons';
import { fitScale, viewportDevice } from '../../../src/client/manager/canvas/deviceFrame';
import { DEVICE_VIEWPORTS } from '../../../src/viewport';

const shapeOf = (value: string, isRotated = false, picked?: string): DeviceShape => {
  const size = viewportSize({ viewport: { value, isRotated } }, {});
  if (size === undefined) throw new Error(`no such viewport: ${value}`);
  return viewportDevice(value, picked, size, {});
};

describe('the device around a viewport', () => {
  test.each([
    ['iphone18pro', 'island'],
    ['iphone14', 'notch'],
    ['iphone14pro', 'island'],
    ['iphone17e', 'notch'],
    ['iphoneSE3', 'home'],
    ['pixel10', 'punch'],
    ['galaxyzfold6open', 'tablet'],
    ['ipadpro11m4', 'tablet'],
    ['surfacepro10', 'tablet'],
    ['macbookair13', 'laptop'],
    ['monitorfhd', 'monitor'],
    ['mobile1', 'punch'],
    ['desktop', 'monitor'],
  ])('%s is drawn as %s', (value, kind) => {
    expect(shapeOf(value).kind).toBe(kind as DeviceShape['kind']);
  });

  test('a size of one’s own looks like its size, and a phone stays the phone it came from', () => {
    expect(shapeOf('390-800').kind).toBe('punch');
    expect(shapeOf('390-800', false, 'iphone17').kind).toBe('island');
    expect(shapeOf('390-800', false, 'iphoneSE3').kind).toBe('home');
    expect(shapeOf('390-800', false, 'macbookair13').kind).toBe('punch');
    expect(shapeOf('900-1200', false, 'iphone17').kind).toBe('tablet');
    expect(shapeOf('1000-600').kind).toBe('monitor');
    expect(shapeOf('1920-1080').kind).toBe('monitor');
  });

  test('a phone on its side has its top on the left; a monitor does not turn', () => {
    const { insets, corners } = shapeOf('iphone17');
    const turned = shapeOf('iphone17', true);
    expect(turned.insets).toEqual({
      top: insets.right,
      right: insets.bottom,
      bottom: insets.left,
      left: insets.top,
    });
    expect(corners).toEqual([0, 0, 46, 46]);
    expect(turned.corners).toEqual([0, 46, 46, 0]);
    expect(shapeOf('monitorfhd', true).isTurned).toBe(false);
    // A laptop's screen stood on end is no laptop
    expect(shapeOf('macbookair13', true).kind).toBe('monitor');
  });

  test('every device shrinks to be seen whole', () => {
    const room = { w: 700, h: 500 };
    for (const id of Object.keys(DEVICE_VIEWPORTS)) {
      for (const isRotated of [false, true]) {
        const shape = shapeOf(id, isRotated);
        const { insets, screen } = shape;
        const scale = fitScale(shape, room);
        expect(scale).toBeLessThan(1);
        expect((insets.left + screen.w + insets.right) * scale).toBeLessThanOrEqual(700.01);
        expect((insets.top + screen.h + insets.bottom) * scale).toBeLessThanOrEqual(500.01);
      }
    }
    expect(fitScale(shapeOf('iphone17'), { w: 5000, h: 5000 })).toBe(1);
  });
});
