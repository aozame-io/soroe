/** Taking a photo for an avatar: the camera is asked for, shown as a mirror, and let go of. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

let fakes: FakePictures;
let stopped: ReturnType<typeof mock>;
let asked: ReturnType<typeof mock>;
/** What the browser answers when the page asks for the camera. */
let answer: () => Promise<unknown>;
/** What the camera gives: happy-dom takes only its own kind for a video. */
const stream = (): MediaStream =>
  Object.assign(new MediaStream(), { getTracks: () => [{ stop: stopped }] });
beforeEach(() => {
  fakes = fakePictures();
  fakes.madeHere = { width: 640, height: 480 };
  stopped = mock(() => undefined);
  answer = async () => stream();
  asked = mock<(what: unknown) => Promise<unknown>>(() => answer());
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: asked },
  });
  Object.defineProperty(HTMLVideoElement.prototype, 'play', {
    configurable: true,
    value: async () => undefined,
  });
  (
    [
      ['videoWidth', 640],
      ['videoHeight', 480],
    ] as const
  ).forEach(([name, value]) => {
    Object.defineProperty(HTMLVideoElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  });
});
afterEach(async () => {
  clear();
  // The frame is measured again a moment after it is drawn. What that draw leaves waiting has to run
  // before happy-dom takes its timers away, or the effects of the next file never start
  await flush(60);
  fakes.restore();
  Reflect.deleteProperty(navigator, 'mediaDevices');
  ['play', 'videoWidth', 'videoHeight'].forEach((name) => {
    Reflect.deleteProperty(HTMLVideoElement.prototype, name);
  });
});

const show = async (props: Partial<Parameters<typeof ui.AvatarUpload>[0]> = {}): Promise<void> => {
  draw(ui.AvatarUpload, { name: 'Aiko Tanaka', onSave: () => undefined, camera: true, ...props });
  await flush(60);
};
const buttons = (text: string): HTMLButtonElement[] =>
  all('button').filter((el) => el.textContent === text) as HTMLButtonElement[];
const press = async (button: HTMLButtonElement | undefined): Promise<void> => {
  button?.click();
  await flush(60);
};
const dialog = (): HTMLDialogElement => one('dialog') as HTMLDialogElement;

describe('the camera', () => {
  test('has a button only where the app asks for it and the device has one', async () => {
    await show({ camera: false });
    expect(buttons('Take a photo')).toEqual([]);
    await show();
    expect(buttons('Take a photo')).toHaveLength(1);
    expect(asked).not.toHaveBeenCalled();
  });
  test('shows what it sees, as a mirror, and the photo goes on to be cut', async () => {
    await show();
    await press(buttons('Take a photo')[0]);
    expect(dialog().open).toBe(true);
    expect(one('dialog h2').textContent).toBe('Take a photo');
    expect(asked).toHaveBeenCalledWith({ video: { facingMode: 'user' } });
    expect(one('video').getAttribute('aria-label')).toBe('Take a photo');
    expect(one('.soroe-camera').className).toContain('is-round');
    expect(one('.soroe-camera').getAttribute('aria-busy')).toBeNull();
    fakes.calls.length = 0;
    await press(buttons('Take a photo')[1]);
    // Drawn from the right edge to the left: the same picture as the mirror showed
    expect(fakes.calls.slice(0, 2)).toEqual([
      ['setTransform', -1, 0, 0, 1, 640, 0],
      ['drawImage', 'VIDEO', 0, 0],
    ]);
    expect(one('dialog h2').textContent).toBe('Adjust the picture');
    expect(all('video')).toEqual([]);
    // The light of the camera goes out once the photo is taken
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(buttons('Save')[0]?.disabled).toBe(false);
  });
  test('takes a photo whatever files the app lets people choose', async () => {
    await show({ accept: 'image/jpeg', maxFileSize: 1 });
    await press(buttons('Take a photo')[0]);
    await press(buttons('Take a photo')[1]);
    expect(one('dialog h2').textContent).toBe('Adjust the picture');
    expect(all('[role="alert"]')).toEqual([]);
  });
  test('that is not allowed closes the dialog and says what else to do', async () => {
    answer = () => Promise.reject(new Error('NotAllowedError'));
    await show({ square: true });
    await press(buttons('Take a photo')[0]);
    expect(dialog().open).toBe(false);
    expect(one('[role="alert"]').textContent).toBe(
      'The camera could not be used. Allow it in the browser, or choose a file.',
    );
  });
  test('is let go of when the dialog is closed while the browser still asks for leave', async () => {
    let allow: (stream: unknown) => void = () => undefined;
    answer = () =>
      new Promise((resolve) => {
        allow = resolve;
      });
    await show();
    await press(buttons('Take a photo')[0]);
    expect(one('.soroe-camera').getAttribute('aria-busy')).toBe('true');
    expect(buttons('Take a photo')[1]?.disabled).toBe(true);
    await press(buttons('Cancel')[0]);
    allow(stream());
    await flush(60);
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(all('[role="alert"]')).toEqual([]);
  });
  test('that shows nothing yet takes no photo', async () => {
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', {
      configurable: true,
      get: () => 0,
    });
    await show();
    await press(buttons('Take a photo')[0]);
    await press(buttons('Take a photo')[1]);
    expect(one('dialog h2').textContent).toBe('Take a photo');
    expect(fakes.writes).toEqual([]);
  });
});

test('cutting a picture and setting an avatar have their words in each language', () => {
  [en, ja, zhHans].forEach((words) => {
    expect(words.cropNow('150%', '90°', false)).toContain('150%');
    expect(words.cropNow('150%', '90°', true).length).toBeGreaterThan(
      words.cropNow('150%', '90°', false).length,
    );
    expect(words.cannotOpen('HEIC')).toContain('HEIC');
    expect(words.tooLarge('5 MB')).toContain('5 MB');
  });
  expect(ja.cropNow('150%', '90°', true)).toBe('150%、90°、左右反転');
  expect(zhHans.cannotOpen('HEIC')).toBe(
    '此浏览器无法打开 HEIC 图片。请选择 JPEG、PNG 或 WebP 文件。',
  );
});
