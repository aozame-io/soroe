/** A picture the browser does not show, turned by the app's own decoder into one that is cut or saved as an avatar. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { ImageDecode } from '../../../packages/ui/jsx/index';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';
import { cropStage } from './cropStage';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { now, show } = cropStage(ui);

let fakes: FakePictures;
const heic = (type = 'image/heic'): File => new File(['x'], 'IMG_1.HEIC', { type });
const status = (): string => now().state.status;
beforeEach(() => {
  fakes = fakePictures();
});
afterEach(async () => {
  clear();
  await flush(60);
  fakes.restore();
});

describe('cutting', () => {
  test('the picture is loading until the decoder is done, and drawing again does not ask again', async () => {
    let give: (address: string) => void = () => undefined;
    const slow = new Promise<string>((resolve) => {
      give = resolve;
    });
    const decode = mock<ImageDecode>(() => slow);
    const file = heic();
    await show({ file, options: { decode } });
    await waitFor(() => decode.mock.calls.length > 0);
    expect(status()).toBe('loading');
    expect(decode.mock.calls).toEqual([['blob:fake/0']]);
    // Another function each time, as an app writes it
    await show({ file, options: { decode: (src) => decode(src) } });
    expect(decode).toHaveBeenCalledTimes(1);
    fakes.at('data:made', 300, 200);
    give('data:made');
    await waitFor(() => status() === 'ready');
    expect([now().state.width, now().state.height]).toEqual([300, 200]);
  });
  test('a decoder that throws leaves the plain failure, and another try asks it again', async () => {
    let isBroken = true;
    const decode = mock<ImageDecode>(async () => {
      if (isBroken) throw new Error('no library');
      return 'data:made';
    });
    fakes.at('data:made', 30, 20);
    await show({ file: heic(), options: { decode } });
    await waitFor(() => status() === 'failed');
    expect(now().state.error).toEqual({ kind: 'unsupported', format: 'HEIC' });
    isBroken = false;
    now().controls.retry();
    await waitFor(() => status() === 'ready');
    expect(decode).toHaveBeenCalledTimes(2);
  });
  test('a file that was replaced before the browser answered is not decoded', async () => {
    const decode = mock<ImageDecode>(async () => 'data:made');
    fakes.isHeld = true;
    await show({ file: heic(), options: { decode } });
    await show({ file: fakes.file('cat.png', 'image/png', 64, 36), options: { decode } });
    fakes.arrive();
    await waitFor(() => status() === 'ready');
    await flush(60);
    expect(now().state.width).toBe(64);
    expect(decode).not.toHaveBeenCalled();
  });
});

describe('an avatar', () => {
  const choose = (file: File): void => {
    const input = one('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const save = (): HTMLButtonElement =>
    all('button').find((el) => el.textContent === 'Save') as HTMLButtonElement;

  // Some systems do not know HEIC, and give such a file no type
  test.each(['image/heic', ''])(
    'a HEIC photo of the type "%s" is decoded, cut and saved',
    async (type) => {
      const onSave = mock<(picture: Blob) => Promise<void>>(async () => undefined);
      const png = fakes.file('made.png', 'image/png', 800, 600);
      const decode = mock<ImageDecode>(async () => png);
      draw(ui.AvatarUpload, { name: 'Aiko Tanaka', onSave, decode });
      await flush(60);
      choose(heic(type));
      await waitFor(() => decode.mock.calls.length > 0 && !save().disabled);
      save().click();
      await waitFor(() => onSave.mock.calls.length > 0);
      expect(onSave.mock.calls[0]?.[0].type).toBe('image/webp');
      expect(decode).toHaveBeenCalledTimes(1);
    },
  );
});
