/** The sliders of a picture behind a frame: how near it is, and the small turn that sets it straight. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { clear, named } from '../../stage';
import { cropStage } from './cropStage';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { now, show, press, slide } = cropStage(ui);

let fakes: FakePictures;
let wide: File;
beforeEach(() => {
  fakes = fakePictures();
  wide = fakes.file('wide.png', 'image/png', 400, 200);
});
afterEach(async () => {
  clear();
  // As in uiImageCrop.test.ts: what the last draw leaves waiting has to run before the next file
  await flush(60);
  fakes.restore();
});

const value = (name: string): string => (named(name) as HTMLInputElement).value;

describe('the sliders', () => {
  test('set the zoom up to the most, and the small turn on top of the quarter turns', async () => {
    await show({ file: wide, options: { maxZoom: 3 } });
    expect(named('Zoom').getAttribute('max')).toBe('300');
    await slide('Zoom', 250);
    expect(now().state.crop.zoom).toBe(2.5);
    expect(named('Zoom').getAttribute('aria-valuetext')).toBe('250%');
    await press('Turn right');
    await slide('Straighten', -10);
    expect(now().state.crop.rotation).toBeCloseTo(80, 9);
    expect(value('Straighten')).toBe('-10');
    expect(named('Straighten').getAttribute('aria-valuetext')).toBe('-10°');
  });
  test('the small turn goes to either end and back, on every quarter turn and in the mirror', async () => {
    await show({ file: wide });
    const go = async (tilts: readonly number[]): Promise<number[]> => {
      const rotations: number[] = [];
      // oxlint-disable-next-line no-restricted-syntax -- スライダーを順に動かす
      for (const tilt of tilts) {
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await slide('Straighten', tilt);
        expect(value('Straighten')).toBe(String(tilt));
        rotations.push(Math.round(now().state.crop.rotation * 1e9) / 1e9);
      }
      return rotations;
    };
    expect(await go([43, 44, 45, 44, 43])).toEqual([43, 44, 45, 44, 43]);
    expect(await go([-44, -45, -44])).toEqual([-44, -45, -44]);
    await press('Turn right');
    expect(await go([-44, -45, -44, 44, 45])).toEqual([46, 45, 46, 134, 135]);
    // At the very end, the quarter turn, the mirror and a step back leave the slider where it belongs
    await press('Turn right');
    expect(value('Straighten')).toBe('45');
    expect(await go([44])).toEqual([-136]);
    await slide('Straighten', 45);
    await press('Flip');
    expect(value('Straighten')).toBe('-45');
    await press('Undo');
    expect(value('Straighten')).toBe('45');
    now().controls.tiltTo(60);
    await flush();
    expect(value('Straighten')).toBe('45');
  });
});
