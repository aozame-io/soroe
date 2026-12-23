/** Zooming with the hand (src/gestures.ts), through the viewer: two fingers, and a trackpad. */
import { beforeEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import type { Viewer, ViewerOptions, ViewerState } from '../src/viewer';
import { a4, fakeEngine, type Fake } from './fakeEngine';
import { lastState, openOn, viewerStage } from './viewerStage';

setupDom();
const stage = viewerStage();

const state = (): ViewerState => lastState(stage);
const open = (fake: Fake, options: Partial<ViewerOptions> = {}): Promise<Viewer> =>
  openOn(stage, fake, { zoom: 1, ...options });

type Finger = { clientX: number; clientY: number };

/** What the fingers are on: the text of a page, which is taken away when the page is painted anew. */
let under: HTMLElement;
beforeEach(() => {
  under = document.createElement('div');
  stage.scroller.append(under);
});

/**
 * Fingers on the pages. happy-dom has no touches of its own: the event carries them as given, and goes
 * to what the fingers came down on, as a browser sends it.
 */
function touch(type: string, fingers: Finger[]): boolean {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = fingers.map((finger) => ({ ...finger, target: under }));
  Object.defineProperty(event, 'touches', { value: touches });
  return under.dispatchEvent(event);
}
const pair = (apart: number, y = 300): Finger[] => [
  { clientX: 200 - apart / 2, clientY: y },
  { clientX: 200 + apart / 2, clientY: y },
];

describe('two fingers on the pages', () => {
  test('moving apart zooms in by as much as they moved, and together zooms out', async () => {
    await open(fakeEngine(a4(3)));
    expect(state().scale).toBe(1);
    touch('touchstart', pair(100));
    // The browser must not zoom the whole screen too
    expect(touch('touchmove', pair(150))).toBe(false);
    expect(state().scale).toBe(1.5);
    expect(state().zoom).toBe(1.5);
    touch('touchmove', pair(250));
    expect(state().scale).toBe(2.5);
    touch('touchmove', pair(50));
    expect(state().scale).toBe(0.5);
  });

  test('goes on when what the fingers are on is taken off the page, as a page painted anew does', async () => {
    await open(fakeEngine(a4(3)));
    touch('touchstart', pair(100));
    touch('touchmove', pair(150));
    under.remove();
    expect(touch('touchmove', pair(200))).toBe(false);
    expect(state().scale).toBe(2);
    touch('touchend', []);
    expect(touch('touchmove', pair(300))).toBe(true);
    expect(state().scale).toBe(2);
  });

  test('stays within the smallest and the largest zoom', async () => {
    await open(fakeEngine(a4(3)));
    touch('touchstart', pair(10));
    touch('touchmove', pair(1000));
    expect(state().scale).toBe(5);
    touch('touchmove', pair(1));
    expect(state().scale).toBe(0.25);
  });

  test('one finger scrolls as always, and a lifted finger ends the pinch', async () => {
    await open(fakeEngine(a4(3)));
    touch('touchstart', [{ clientX: 10, clientY: 10 }]);
    expect(touch('touchmove', [{ clientX: 10, clientY: 90 }])).toBe(true);
    touch('touchstart', pair(100));
    touch('touchend', [{ clientX: 150, clientY: 300 }]);
    // Two fingers again without a start (the second one came back): nothing is taken from before
    expect(touch('touchmove', pair(300))).toBe(true);
    touch('touchstart', pair(100));
    touch('touchcancel', []);
    expect(touch('touchmove', pair(300))).toBe(true);
    expect(state().scale).toBe(1);
  });

  test('what is between the fingers stays between them', async () => {
    await open(fakeEngine(a4(3)));
    // 300 pixels down the window of a file scrolled to 500: the place 800 down the file, of which 12
    // are the gap above the first page
    stage.scroller.scrollTop = 500;
    touch('touchstart', pair(100, 300));
    touch('touchmove', pair(200, 300));
    expect(state().scale).toBe(2);
    expect(stage.scroller.scrollTop).toBe(12 + (800 - 12) * 2 - 300);
  });

  test('does nothing while no file is open, and after the viewer is gone', async () => {
    const made = await open(fakeEngine(a4(3), { fails: new Error('no') }));
    touch('touchstart', pair(100));
    expect(touch('touchmove', pair(200))).toBe(true);
    made.destroy();
    const again = await open(fakeEngine(a4(3)));
    again.destroy();
    touch('touchstart', pair(100));
    expect(touch('touchmove', pair(200))).toBe(true);
  });
});

describe('a pinch on a trackpad', () => {
  test('holds the place under the pointer', async () => {
    await open(fakeEngine(a4(3)));
    stage.scroller.scrollTop = 500;
    const event = new WheelEvent('wheel', { cancelable: true, deltaY: -200 * Math.log(2) });
    Object.defineProperty(event, 'ctrlKey', { value: true });
    Object.defineProperty(event, 'clientY', { value: 300 });
    stage.scroller.dispatchEvent(event);
    expect(state().scale).toBe(2);
    expect(stage.scroller.scrollTop).toBe(12 + (800 - 12) * 2 - 300);
  });
});
