/** Cutting a picture and setting an avatar, compiled for each framework, in a real Chrome: files, pixels and fingers. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
let view: Bun.WebView;
beforeAll(async () => {
  pages = await openPages();
  ({ view } = pages);
});
afterAll(() => pages.close());

type Report = {
  status: string;
  width: number;
  height: number;
  canUndo: boolean;
  crop: { x: number; y: number; zoom: number; rotation: number; flip: boolean };
  saved: { type: string; size: number }[];
  removed: number;
};

/**
 * In the page: a photo as a phone writes it. 40 by 20 pixels lying on its side, red on the left and
 * blue on the right, with EXIF data that says "turn me a quarter to the right" and where it was
 * taken. Shown the right way up it is 20 by 40, red at the top.
 */
const PHOTO = `(async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 40; canvas.height = 20;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f00'; context.fillRect(0, 0, 20, 20);
  context.fillStyle = '#00f'; context.fillRect(20, 0, 20, 20);
  const jpeg = new Uint8Array(await (await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 1))).arrayBuffer());
  const tiff = [
    0x4d, 0x4d, 0, 42, 0, 0, 0, 8,
    0, 2,
    0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0,
    0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 38,
    0, 0, 0, 0,
    0, 1,
    0, 1, 0, 2, 0, 0, 0, 2, 0x4e, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const length = exif.length + 2;
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, length >> 8, length & 255, ...exif, ...jpeg.slice(2)]);
  return new File([bytes], 'photo.jpg', { type: 'image/jpeg' });
})()`;

/** In the page: the size, the format and four pixels of a file, and whether the word Exif is in its bytes. */
const LOOK = `async (blob) => {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width; canvas.height = bitmap.height;
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, 0, 0);
  const at = (x, y) => [...context.getImageData(x, y, 1, 1).data.slice(0, 3)].map((v) => (v > 128 ? 1 : 0)).join('');
  const text = new TextDecoder('latin1').decode(await blob.arrayBuffer());
  return JSON.stringify({
    type: blob.type, width: bitmap.width, height: bitmap.height,
    top: at(bitmap.width / 2, 2), bottom: at(bitmap.width / 2, bitmap.height - 3),
    left: at(2, bitmap.height / 4), right: at(bitmap.width - 3, (bitmap.height * 3) / 4),
    hasExif: text.includes('Exif'),
  });
}`;

describe.each(FRAMEWORKS)('%s', (framework) => {
  const report = async (): Promise<Report> => (await pages.read('#crop > output')) as Report;
  const until = async (is: (now: Report) => boolean): Promise<Report> => {
    // oxlint-disable-next-line no-restricted-syntax -- 描かれるまで順に待つ
    for (let i = 0; i < 60; i += 1) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const now = await report();
      if (is(now)) return now;
    }
    throw new Error(`not reached: ${JSON.stringify(await report())}`);
  };
  const run = async <T = unknown>(script: string): Promise<T> => {
    const value = await view.evaluate<T>(script);
    await report();
    return value;
  };
  const look = async (output: string): Promise<Record<string, unknown>> =>
    JSON.parse(await run<string>(`cropGallery.controls.toBlob(${output}).then(${LOOK})`)) as Record<
      string,
      unknown
    >;
  const give = (): Promise<unknown> => run(`${PHOTO}.then((file) => cropGallery.setFile(file))`);

  test('a photo that lies on its side is cut the right way up, and the new file says nothing of where it was taken', async () => {
    await pages.load(framework);
    await give();
    expect(await until((now) => now.status === 'ready')).toMatchObject({ width: 20, height: 40 });
    // The file that was chosen does carry it
    expect(
      await run(
        `${PHOTO}.then((f) => f.arrayBuffer()).then((b) => new TextDecoder('latin1').decode(b).includes('Exif'))`,
      ),
    ).toBe(true);
    expect(await look(`{ type: 'image/png' }`)).toEqual({
      type: 'image/png',
      width: 20,
      height: 40,
      top: '100',
      bottom: '001',
      left: '100',
      right: '001',
      hasExif: false,
    });
    const jpeg = await look(`{ type: 'image/jpeg', width: 100 }`);
    expect(jpeg['hasExif']).toBe(false);
    expect(await look(`{ type: ['image/webp', 'image/jpeg'], width: 100 }`)).toMatchObject({
      type: 'image/webp',
      width: 100,
      height: 200,
      hasExif: false,
    });
  });

  test('the buttons turn and mirror what is written, and a step is taken back', async () => {
    await pages.load(framework);
    await give();
    await until((now) => now.status === 'ready');
    await run(`document.querySelector('#crop [aria-label="Turn right"]').click()`);
    await until((now) => now.crop.rotation === 90);
    // A quarter to the right: what was at the top is on the right
    expect(await look(`{ type: 'image/png', width: 20 }`)).toMatchObject({
      left: '001',
      right: '100',
    });
    await run(`document.querySelector('#crop [aria-label="Flip"]').click()`);
    await until((now) => now.crop.flip);
    expect(await look(`{ type: 'image/png', width: 20 }`)).toMatchObject({
      left: '100',
      right: '001',
    });
    await run(`document.querySelector('#crop [aria-label="Undo"]').click()`);
    await run(`document.querySelector('#crop [aria-label="Undo"]').click()`);
    expect(await until((now) => !now.canUndo)).toMatchObject({
      crop: { rotation: 0, flip: false, zoom: 1 },
    });
  });

  test('two fingers that spread make it larger, one finger moves it, and the wheel comes nearer', async () => {
    await pages.load(framework);
    await give();
    await until((now) => now.status === 'ready');
    const finger = (type: string, id: number, x: number, y: number): string =>
      `frame.dispatchEvent(new PointerEvent('${type}', { pointerId: ${String(id)}, pointerType: 'touch', clientX: box.left + ${String(x)}, clientY: box.top + ${String(y)}, bubbles: true, cancelable: true }));`;
    const onFrame = (script: string): Promise<unknown> =>
      run(
        `(() => { const frame = document.querySelector('#crop canvas').parentElement; const box = frame.getBoundingClientRect(); ${script} })()`,
      );
    await onFrame(
      finger('pointerdown', 1, 80, 200) +
        finger('pointerdown', 2, 120, 200) +
        finger('pointermove', 2, 160, 200) +
        finger('pointerup', 1, 80, 200) +
        finger('pointerup', 2, 160, 200),
    );
    const spread = await until((now) => now.crop.zoom > 1);
    expect(spread.crop.zoom).toBeCloseTo(2, 5);
    expect(spread.crop.rotation).toBe(0);
    await onFrame(
      finger('pointerdown', 1, 100, 200) +
        finger('pointermove', 1, 100, 160) +
        finger('pointerup', 1, 100, 160),
    );
    // The picture went up with the finger: the frame shows what is further down
    const moved = await until((now) => now.crop.y !== spread.crop.y);
    expect(moved.crop.y).toBeGreaterThan(spread.crop.y);
    await onFrame(
      `frame.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, clientX: box.left + 100, clientY: box.top + 200, bubbles: true, cancelable: true }));`,
    );
    const nearer = await until((now) => now.crop.zoom > 2.1);
    expect(nearer.crop.zoom).toBeCloseTo(2 * Math.exp(0.3), 5);
  });

  test('an avatar is chosen as a file, cut in the dialog, and the app gets a small picture', async () => {
    await pages.load(framework);
    await report();
    await run(`${PHOTO}.then((file) => {
      const input = document.querySelector('#crop input[type=file]');
      const files = new DataTransfer();
      files.items.add(file);
      input.files = files.files;
      // A browser tells both, in this order: hono/jsx listens to the first, React and Preact to the second
      for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
    })`);
    const save = `[...document.querySelectorAll('#crop dialog button')].find((b) => b.textContent === 'Save')`;
    // oxlint-disable-next-line no-restricted-syntax -- 読み込まれるまで順に待つ
    for (let i = 0; i < 40; i += 1) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      if (await run<boolean>(`${save} !== undefined && !${save}.disabled`)) break;
    }
    expect(await run(`document.querySelector('#crop dialog').open`)).toBe(true);
    await run(`${save}.click()`);
    const { saved } = await until((now) => now.saved.length === 1);
    expect(saved[0]?.type).toBe('image/webp');
    expect(await run(`document.querySelector('#crop dialog').open`)).toBe(false);
    // The picture that was saved is shown at once, and can now be removed
    expect(
      await run(`document.querySelector('#crop [role=group] > span img').src.startsWith('blob:')`),
    ).toBe(true);
    await run(
      `[...document.querySelectorAll('#crop button')].find((b) => b.textContent === 'Remove picture').click()`,
    );
    const gone = await until((now) => now.removed === 1);
    expect(gone.removed).toBe(1);
    expect(await run(`document.querySelector('#crop [role=group] > span img')`)).toBeNull();
  });
});
