/** A picture behind a frame: its buttons, sliders and keys, what is said, and the steps that are taken back. */
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, named, one } from '../../stage';
import { cropStage, off } from './cropStage';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { now, show, press, slide } = cropStage(ui);

let fakes: FakePictures;
let wide: File;
beforeEach(() => {
  fakes = fakePictures();
  wide = fakes.file('wide.png', 'image/png', 400, 200);
  // happy-dom lays nothing out: the frame is 200 wide
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 200,
  });
});
afterEach(async () => {
  clear();
  // The frame is measured again a moment after it is drawn. What that draw leaves waiting has to run
  // before happy-dom takes its timers away, or the effects of the next file never start
  await flush(60);
  fakes.restore();
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
  setSystemTime();
});

// Reading a picture and drawing it into the canvas both come some time after a draw, later on a slow machine
const isReady = (): boolean => now().state.status === 'ready';
const size = (): number[] => {
  const view = one('canvas') as HTMLCanvasElement;
  return [view.width, view.height];
};
const isDrawn = (width: number, height: number) => (): boolean =>
  size()[0] === width && size()[1] === height;
const frame = (): HTMLElement => one('canvas').parentElement as HTMLElement;
const said = (): string => one('[role="status"]').textContent;
const value = (name: string): string => (named(name) as HTMLInputElement).value;

describe('before there is a picture', () => {
  test('the frame is empty and nothing can be pressed', async () => {
    await show({ file: null });
    expect(now().state).toMatchObject({
      status: 'empty',
      width: 0,
      canUndo: false,
      changed: false,
    });
    expect(off()).toEqual([
      'Zoom out',
      'Zoom',
      'Zoom in',
      'Straighten',
      'Move left',
      'Move up',
      'Move down',
      'Move right',
      'Turn left',
      'Turn right',
      'Flip',
      'Undo',
      'Reset',
    ]);
    expect(named('Cover').getAttribute('role')).toBe('group');
    expect(frame().getAttribute('aria-busy')).toBeNull();
    await expect(now().controls.toBlob()).rejects.toThrow('no picture');
  });
  test('while it is read the frame says so, and then shows the picture as sharp as the frame is wide', async () => {
    fakes.isHeld = true;
    await show({ file: wide });
    expect(now().state.status).toBe('loading');
    expect(frame().getAttribute('aria-busy')).toBe('true');
    expect(frame().textContent).toBe('Loading');
    fakes.arrive();
    await waitFor(isDrawn(200, 200));
    expect(now().state).toMatchObject({ status: 'ready', width: 400, height: 200, ratio: 1 });
    expect(frame().getAttribute('aria-busy')).toBeNull();
    expect(size()).toEqual([200, 200]);
    expect(fakes.calls.at(-1)).toEqual(['drawImage', 'CANVAS', 0, 0]);
    expect(off()).toEqual(['Undo', 'Reset']);
  });
});

describe('the buttons', () => {
  test('come nearer and go back, and say what the picture is now', async () => {
    await show({ file: wide });
    expect(said()).toBe('');
    await press('Zoom in');
    expect(value('Zoom')).toBe('125');
    expect(said()).toBe('125%, 0°');
    await press('Zoom out');
    expect(value('Zoom')).toBe('100');
  });
  test('move the picture a step, as the arrow keys do on any of the four', async () => {
    await show({ file: wide });
    // A square frame on a wide picture: there is room to the sides, none up and down
    await press('Move left');
    expect(now().state.crop.x).toBeCloseTo(0.5 + (0.05 * 200) / 400, 9);
    await press('Move right');
    await press('Move right');
    expect(now().state.crop.x).toBeCloseTo(0.5 - (0.05 * 200) / 400, 9);
    await press('Move up');
    await press('Move down');
    expect(now().state.crop.y).toBe(0.5);
    const key = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
    named('Move up').dispatchEvent(key);
    await flush();
    expect(key.defaultPrevented).toBe(true);
    expect(now().state.crop.x).toBeCloseTo(0.5, 9);
    const other = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    named('Move up').dispatchEvent(other);
    expect(other.defaultPrevented).toBe(false);
  });
  test('turn it by quarters and mirror it', async () => {
    await show({ file: wide });
    await press('Turn right');
    expect(now().state.crop.rotation).toBe(90);
    expect(said()).toBe('100%, 90°');
    await press('Turn left');
    await press('Turn left');
    expect(now().state.crop.rotation).toBe(-90);
    await press('Flip');
    expect(now().state.crop).toMatchObject({ flip: true, rotation: 90 });
    expect(said()).toBe('100%, 90°, flipped');
  });
});

describe('steps back', () => {
  test('moves that follow each other closely are one step, a button is a step each, and reset can be taken back too', async () => {
    setSystemTime(new Date('2026-12-24T00:00:00Z'));
    await show({ file: wide });
    await slide('Zoom', 150);
    await slide('Zoom', 200);
    setSystemTime(new Date('2026-12-24T00:00:02Z'));
    await slide('Zoom', 300);
    await press('Turn right');
    await press('Turn right');
    expect(now().state).toMatchObject({ canUndo: true, changed: true });
    await press('Reset');
    expect(now().state.crop).toMatchObject({ zoom: 1, rotation: 0 });
    expect(now().state.changed).toBe(false);
    const seen: number[][] = [];
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ戻す
    for (let i = 0; i < 5; i += 1) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await press('Undo');
      seen.push([now().state.crop.zoom, now().state.crop.rotation]);
    }
    expect(seen).toEqual([
      [3, 180],
      [3, 90],
      [3, 0],
      [2, 0],
      [1, 0],
    ]);
    expect(off()).toEqual(['Undo', 'Reset']);
    now().controls.undo();
    expect(now().state.crop.zoom).toBe(1);
  });
  test('a press that changes nothing is no step', async () => {
    await show({ file: wide });
    await press('Zoom out');
    await press('Move up');
    expect(now().state.canUndo).toBe(false);
  });
});

describe('the shape of the frame', () => {
  const ratios = [
    { title: 'Square', ratio: 1 },
    { title: 'Wide', ratio: 2 },
  ];
  test('is chosen from the ones that are given, and the frame and the picture follow', async () => {
    await show({ file: wide, ratios });
    expect(named('Shape').getAttribute('role')).toBe('radiogroup');
    const [, second] = all('input[type="radio"]');
    second?.click();
    await waitFor(isDrawn(200, 100));
    expect(now().state.ratio).toBe(2);
    // happy-dom writes the ratio out
    expect(frame().style.aspectRatio).toBe('2 / 1');
    expect(size()).toEqual([200, 100]);
    await press('Undo');
    expect(now().state.ratio).toBe(1);
  });
  test('follows the app when it gives another one', async () => {
    await show({ file: wide, options: { ratio: 1 } });
    await show({ file: wide, options: { ratio: 2 } });
    expect(now().state).toMatchObject({ ratio: 2, status: 'ready' });
    expect(all('[role="radiogroup"]')).toEqual([]);
  });
  test('that is given while the picture is still read is the one it is shown in', async () => {
    fakes.isHeld = true;
    await show({ file: wide, options: { ratio: 1 } });
    await show({ file: wide, options: { ratio: 2 } });
    expect(now().state).toMatchObject({ ratio: 2, status: 'loading' });
    fakes.arrive();
    await waitFor(isReady);
    expect(now().state).toMatchObject({ ratio: 2, status: 'ready', canUndo: false });
  });
  test('a circle is drawn over it for an avatar', async () => {
    await show({ file: wide, round: true });
    expect(frame().className).toBe('soroe-frame is-ready');
    expect(all('.soroe-ring')).toHaveLength(1);
  });
});

describe('a picture that cannot be shown', () => {
  test('is said in the frame, with the name of a format this browser does not open', async () => {
    await show({ file: new File(['x'], 'IMG_1.heic', { type: 'image/heic' }) });
    expect(now().state).toMatchObject({
      status: 'failed',
      error: { kind: 'unsupported', format: 'HEIC' },
      canRetry: false,
    });
    expect(one('[role="alert"]').textContent).toBe(
      'This browser cannot open HEIC pictures. Choose a JPEG, PNG or WebP file.',
    );
    expect(all('[role="alert"] button')).toEqual([]);
    await show({ file: new File(['x'], 'broken.png', { type: 'image/png' }) });
    expect(one('[role="alert"]').textContent).toBe(
      'This file could not be read as a picture. Choose another one.',
    );
  });
  test('at an address it can be tried again', async () => {
    await show({ file: '/me.png' });
    expect(now().state).toMatchObject({ status: 'failed', canRetry: true });
    fakes.at('/me.png', 300, 300);
    one('[role="alert"] button').click();
    await waitFor(isReady);
    expect(now().state).toMatchObject({ status: 'ready', width: 300 });
    expect(all('[role="alert"]')).toEqual([]);
  });
  test('of two that are given one after the other, only the last is shown', async () => {
    fakes.isHeld = true;
    await show({ file: wide });
    await show({ file: fakes.file('tall.png', 'image/png', 100, 300) });
    fakes.arrive();
    await waitFor(isReady);
    expect(now().state).toMatchObject({ width: 100, height: 300 });
    await show({ file: new File(['x'], 'a.heic', { type: 'image/heic' }) });
    await show({ file: null });
    expect(now().state.status).toBe('empty');
  });
});

describe('the app', () => {
  test('says where it starts, sets a crop of its own, and turns and zooms around a point', async () => {
    await show({ file: wide, options: { start: { zoom: 2, x: 0 }, limit: 200 } });
    // Made smaller first, and the start is brought onto the picture
    expect(now().state).toMatchObject({ width: 200, height: 100, changed: false });
    expect(now().state.crop).toMatchObject({ zoom: 2, x: 0.125 });
    const { controls } = now();
    controls.set({ x: 0.5, y: 0.5, zoom: 9, rotation: 0, flip: false });
    await flush();
    expect(now().state.crop.zoom).toBe(5);
    controls.zoomBy(0.5, { x: 0, y: 0 });
    controls.turnBy(30);
    controls.turnBy(15, { x: 0.1, y: 0.1 });
    controls.moveBy(0.01, 0.01);
    await flush();
    expect(now().state.crop.rotation).toBeCloseTo(45, 9);
    controls.reset();
    await flush();
    expect(now().state.crop).toMatchObject({ zoom: 2, x: 0.125 });
  });
  test('gets the part in the frame as a file of the size and the format it asks for', async () => {
    await show({ file: wide, options: { ratio: 2 } });
    await press('Flip');
    fakes.calls.length = 0;
    const file = await now().controls.toBlob({ width: 100, type: 'image/jpeg', quality: 0.7 });
    expect(file.type).toBe('image/jpeg');
    expect(fakes.writes).toEqual([{ type: 'image/jpeg', quality: 0.7, width: 100, height: 50 }]);
    // Mirrored: drawn from the right edge to the left, a quarter of the size
    expect(fakes.calls).toContainEqual(['setTransform', -0.25, -0, -0, 0.25, 100, 0]);
  });
});
