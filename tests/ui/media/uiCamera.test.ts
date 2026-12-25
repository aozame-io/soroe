/** Taking a photo: the camera is asked for, turned round, lit, looked at and let go of. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { alert, button, fakeCamera, press, until, type FakeCamera } from './fakeCamera';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { cameraErrorOf, openCamera, setCameraLight } =
  await import('../../../packages/ui/jsx/lib/camera');
const { ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

let fake: FakeCamera;
let pictures: FakePictures;
beforeEach(() => {
  fake = fakeCamera();
  pictures = fakePictures();
});
afterEach(async () => {
  clear();
  await flush(60);
  pictures.restore();
  fake.restore();
});

type Props = Parameters<typeof ui.PhotoCamera>[0];
const photos = mock<Props['onPhoto']>(() => undefined);
const show = (props: Partial<Props> = {}): void => {
  photos.mockClear();
  draw(ui.PhotoCamera, { label: 'Receipt', onPhoto: photos, ...props });
};
const said = (): string => one('[role="status"]').textContent;
const isOn = (): Promise<HTMLElement> => until(() => button('Take a photo'));
const start = async (props: Partial<Props> = {}): Promise<void> => {
  show(props);
  await press('Use the camera');
  await isOn();
};

describe('a photo', () => {
  test('is taken, looked at and handed over. Then the camera is let go of', async () => {
    show();
    expect(fake.asked).toEqual([]);
    await press('Use the camera');
    const shoot = await isOn();
    expect(fake.asked).toEqual([
      {
        audio: false,
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          facingMode: { ideal: 'environment' },
        },
      },
    ]);
    await waitFor(() => said() === 'The camera is on');
    // The focus goes from button to button
    await waitFor(() => document.activeElement === shoot);
    await press('Take a photo');
    const use = await until(() => button('Use this photo'));
    await waitFor(() => document.activeElement === use);
    expect(said()).toBe('Photo taken');
    expect(one('img').getAttribute('alt')).toBe('Receipt: Photo taken');
    expect(photos).not.toHaveBeenCalled();
    expect(pictures.writes).toMatchObject([
      { type: 'image/jpeg', quality: 0.92, width: 640, height: 480 },
    ]);
    await press('Use this photo');
    expect(photos).toHaveBeenCalledTimes(1);
    expect(photos.mock.calls[0]?.[0]).toMatchObject({ width: 640, height: 480 });
    expect(photos.mock.calls[0]?.[0].blob).toBeInstanceOf(Blob);
    expect(fake.open()).toBe(0);
    const again = await until(() => button('Use the camera'));
    await waitFor(() => document.activeElement === again);
    await waitFor(() => pictures.revoked.length === 1);
  });
  test('can be taken again, with the camera still on', async () => {
    await start();
    await press('Take a photo');
    await press('Take it again');
    await isOn();
    expect(all('img')).toEqual([]);
    expect(photos).not.toHaveBeenCalled();
    expect(fake.asked).toHaveLength(1);
    expect(fake.open()).toBe(1);
  });
  test('after photo with continuous, in the format that was asked for', async () => {
    await start({ continuous: true, type: 'image/webp', quality: 0.5, width: 800, height: 600 });
    expect(fake.asked[0]?.video).toMatchObject({ width: { ideal: 800 }, height: { ideal: 600 } });
    await press('Take a photo');
    await waitFor(() => photos.mock.calls.length === 1);
    await press('Take a photo');
    await waitFor(() => photos.mock.calls.length === 2);
    expect(pictures.writes[0]).toMatchObject({ type: 'image/webp', quality: 0.5 });
    expect(button('Use this photo')).toBeUndefined();
    expect(fake.open()).toBe(1);
  });
  test('is not taken while the camera shows nothing', async () => {
    fake.size = { width: 0, height: 0 };
    await start();
    await press('Take a photo');
    await flush();
    expect(pictures.writes).toEqual([]);
    expect(button('Use this photo')).toBeUndefined();
  });
});

describe('the camera', () => {
  test('starts by itself with autoStart, and goes with the part', async () => {
    show({ autoStart: true });
    await isOn();
    expect(fake.open()).toBe(1);
    clear();
    await waitFor(() => fake.open() === 0);
  });
  test('is closed with the button', async () => {
    await start();
    named('Close').click();
    await until(() => button('Use the camera'));
    expect(fake.open()).toBe(0);
  });
  test('that is allowed after the part is gone is let go of at once', async () => {
    fake.isAsking = true;
    show();
    await press('Use the camera');
    await waitFor(() => button('Use the camera')?.getAttribute('aria-busy') === 'true');
    clear();
    fake.answer();
    await flush();
    expect(fake.open()).toBe(0);
  });
  test('of a phone is turned round: the first is closed, and the front one shows as a mirror', async () => {
    fake.devices = ['back', 'front'];
    fake.settings = [{ facingMode: 'environment' }, { facingMode: 'user' }];
    await start();
    expect(one('video').className).not.toContain('is-mirror');
    named('Switch camera').click();
    await waitFor(() => one('video').className.includes('is-mirror'));
    expect(fake.asked[1]?.video).toMatchObject({ facingMode: { ideal: 'user' } });
    expect(fake.open()).toBe(1);
  });
  test('of a computer goes to the next one in the list', async () => {
    fake.devices = ['a', 'b'];
    fake.settings = [{ deviceId: 'b' }, { deviceId: 'a' }];
    await start();
    named('Switch camera').click();
    await waitFor(() => fake.asked.length === 2);
    expect(fake.asked[1]?.video).toMatchObject({ deviceId: { exact: 'a' } });
    await isOn();
  });
  test('has buttons only for what it can do', async () => {
    await start();
    expect(all('[aria-label="Switch camera"], [aria-label="Light"]')).toEqual([]);
  });
  test('has a light that goes on and off', async () => {
    fake.hasLight = true;
    await start();
    expect(named('Light').getAttribute('aria-pressed')).toBe('false');
    named('Light').click();
    await waitFor(() => named('Light').getAttribute('aria-pressed') === 'true');
    named('Light').click();
    await waitFor(() => named('Light').getAttribute('aria-pressed') === 'false');
    expect(fake.lights).toEqual([
      { advanced: [{ torch: true }] },
      { advanced: [{ torch: false }] },
    ]);
    const dark = {
      getVideoTracks: () => [{ applyConstraints: () => Promise.reject(new Error('No light')) }],
    };
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 使うのは映像のトラックだけ
    expect(await setCameraLight(dark as unknown as MediaStream, true)).toBe(false);
  });
});

describe('without a camera', () => {
  test('the reason shows with what to do next, and the app is told', async () => {
    fake.refusal = 'NotAllowedError';
    const onError = mock(() => undefined);
    show({ onError });
    await press('Use the camera');
    expect(await alert()).toStartWith('The camera is not allowed.');
    expect(onError).toHaveBeenCalledWith('denied');
    // Allowed now: the reason goes
    fake.refusal = undefined;
    await press('Use the camera');
    await isOn();
    expect(all('[role="alert"]')).toEqual([]);
  });
  test('the app says it in its own words', async () => {
    fake.refusal = 'NotFoundError';
    show({ errors: { missing: 'Choose a file below.' } });
    await press('Use the camera');
    expect(await alert()).toBe('Choose a file below.');
  });
  test('a picture that is put in place again while it starts is no failure', async () => {
    const waiting: ((why: Error) => void)[] = [];
    Object.defineProperty(HTMLVideoElement.prototype, 'play', {
      configurable: true,
      value: () =>
        waiting.length > 0
          ? Promise.resolve()
          : new Promise((_resolve, reject) => {
              waiting.push(reject);
            }),
    });
    let camera: ReturnType<typeof ui.useCamera> | undefined;
    const onError = mock(() => undefined);
    function Page() {
      camera = ui.useCamera({ onError });
      return null;
    }
    draw(Page, {});
    const videos = [document.createElement('video'), document.createElement('video')] as const;
    camera?.attach(videos[0]);
    camera?.start();
    await waitFor(() => waiting.length === 1);
    camera?.attach(videos[1]);
    await waitFor(() => camera?.state === 'on');
    // As a browser does with a video that loses its picture
    waiting[0]?.(new DOMException('Interrupted', 'AbortError'));
    await flush();
    expect([camera?.state, onError.mock.calls.length]).toEqual(['on', 0]);
    // A browser plays without a press only what is silent
    expect(videos[1].muted).toBe(true);
  });
  test('that was unplugged, or shows no picture, there is nothing to look at any more', async () => {
    await start();
    await press('Take a photo');
    await until(() => button('Use this photo'));
    fake.unplug();
    expect(await alert()).toStartWith('The camera stopped');
    expect(button('Use this photo')).toBeUndefined();
    fake.doesNotPlay = true;
    await press('Use the camera');
    await waitFor(() => fake.asked.length === 2);
    await waitFor(() => all('[role="alert"]').length === 1);
    expect(await alert()).toStartWith('The camera did not');
    expect(fake.open()).toBe(0);
  });
  test('each failure of the browser is one of five reasons', () => {
    const of = (name: string): string => cameraErrorOf(new DOMException('No', name));
    expect(['NotAllowedError', 'SecurityError'].map(of)).toEqual(['denied', 'denied']);
    expect(['NotFoundError', 'OverconstrainedError'].map(of)).toEqual(['missing', 'missing']);
    expect(['NotReadableError', 'AbortError'].map(of)).toEqual(['busy', 'busy']);
    expect([of('NotSupportedError'), of('DataError'), cameraErrorOf('no')]).toEqual([
      'unsupported',
      'failed',
      'failed',
    ]);
  });
  test('a page without https is given none', async () => {
    fake.restore();
    const ask = { side: 'back', width: 1, height: 1 } as const;
    expect(await openCamera(ask).catch(cameraErrorOf)).toBe('unsupported');
  });
});

test('what is read is said in each language', () => {
  expect(ja.codeRead('42')).toBe('読み取りました: 42');
  expect(zhHans.codeRead('42')).toBe('已读取：42');
});
