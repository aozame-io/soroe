/** Reading a picture file and writing a part of it: sizes, formats, and what is told when it does not open. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { WHOLE } from '../../../packages/ui/jsx/lib/cropMath';
import type { ImageDecode } from '../../../packages/ui/jsx/lib/imageDecode';
import { setupDom } from '../../dom';
import { fakePictures, type FakePictures } from './fakePictures';

setupDom();
const { drawCrop, formatOf, readPicture, whyNot, writeCrop } =
  await import('../../../packages/ui/jsx/lib/cropPicture');

let fakes: FakePictures;
beforeEach(() => {
  fakes = fakePictures();
});
afterEach(() => fakes.restore());

const failure = async (file: Blob | string, decode?: ImageDecode): Promise<unknown> => {
  try {
    await readPicture(file, 4096, decode);
  } catch (error) {
    return error;
  }
  return 'read';
};

describe('reading', () => {
  test('a picture is drawn once at its own size, and the address made for the file is given back', async () => {
    const source = await readPicture(fakes.file('cat.png', 'image/png', 640, 360), 4096);
    expect([source.width, source.height, source.canvas.width, source.canvas.height]).toEqual([
      640, 360, 640, 360,
    ]);
    expect(fakes.calls).toEqual([['drawImage', 'IMG', 0, 0, 640, 360]]);
    expect(fakes.made).toEqual(['blob:fake/0']);
    expect(fakes.revoked).toEqual(['blob:fake/0']);
    // Its own file needs no leave to be read
    expect(fakes.asked[0]).toEqual({ address: 'blob:fake/0', crossOrigin: null });
  });
  test('a large photo is made smaller, so that its longer side is the limit', async () => {
    const wide = await readPicture(fakes.file('wide.jpg', 'image/jpeg', 8000, 6000), 2000);
    expect([wide.width, wide.height]).toEqual([2000, 1500]);
    const tall = await readPicture(fakes.file('tall.jpg', 'image/jpeg', 3, 9000), 3000);
    expect([tall.width, tall.height]).toEqual([1, 3000]);
  });
  test("a picture at an address of another site is asked for with leave to read it, a page's own data is not", async () => {
    fakes.at('https://example.com/a.png', 10, 10);
    fakes.at('data:image/png;base64,AA', 10, 10);
    await readPicture('https://example.com/a.png', 4096);
    await readPicture('data:image/png;base64,AA', 4096);
    expect(fakes.asked.map((asked) => asked.crossOrigin)).toEqual(['anonymous', null]);
    expect(fakes.made).toEqual([]);
  });
  test('a format the browser does not open is named, a broken file and a missing address are not', async () => {
    expect(await failure(new File(['x'], 'IMG_1.HEIC', { type: 'image/heic' }))).toEqual({
      kind: 'unsupported',
      format: 'HEIC',
    });
    // Some systems give such a file no type
    expect(await failure(new File(['x'], 'scan.tiff', { type: '' }))).toEqual({
      kind: 'unsupported',
      format: 'TIFF',
    });
    expect(await failure(new File(['x'], 'broken.png', { type: 'image/png' }))).toEqual({
      kind: 'unreadable',
    });
    expect(await failure(new File(['x'], 'notes.txt', { type: 'text/plain' }))).toEqual({
      kind: 'unreadable',
    });
    expect(await failure(new Blob(['x']))).toEqual({ kind: 'unreadable' });
    expect(await failure('https://example.com/gone.png')).toEqual({ kind: 'unreadable' });
    // Every address made for a file was given back, also after a failure
    expect(fakes.revoked).toEqual(fakes.made);
  });
  test("the app's decoder is asked once for what the browser does not show, and what it gives is cut", async () => {
    const heic = new File(['x'], 'IMG_1.HEIC', { type: 'image/heic' });
    const asked: string[] = [];
    // The bytes of a picture: its address is made here, and given back like the file's
    const png = fakes.file('made.png', 'image/png', 300, 200);
    const read = await readPicture(heic, 4096, async (address) => {
      asked.push(address);
      expect(fakes.revoked).toEqual([]);
      return png;
    });
    expect([read.width, read.height]).toEqual([300, 200]);
    expect(asked).toEqual(['blob:fake/0']);
    expect(fakes.made).toEqual(['blob:fake/0', 'blob:fake/1']);
    expect(fakes.revoked).toEqual(fakes.made);
    // An address: the app made it, and it stays the app's
    fakes.at('blob:app/1', 30, 20);
    const other = await readPicture('https://example.com/a.heic', 4096, async () => 'blob:app/1');
    expect([other.width, other.height]).toEqual([30, 20]);
    expect(fakes.revoked).not.toContain('blob:app/1');
  });
  test('the decoder is not asked for a picture the browser shows, and its failure is a plain one', async () => {
    const never = async (): Promise<string> => {
      throw new Error('must not be asked');
    };
    const cat = await readPicture(fakes.file('cat.png', 'image/png', 64, 36), 4096, never);
    expect(cat.width).toBe(64);
    const heic = new File(['x'], 'IMG_1.HEIC', { type: 'image/heic' });
    const named = { kind: 'unsupported', format: 'HEIC' };
    expect(await failure(heic, never)).toEqual(named);
    // What it gives does not open either
    expect(await failure(heic, async () => new File(['x'], 'b.png'))).toEqual(named);
    expect(fakes.revoked).toEqual(fakes.made);
  });
  test('a drawing without a size of its own cannot be cut', async () => {
    expect(await failure(fakes.file('plain.svg', 'image/svg+xml', 0, 0))).toEqual({
      kind: 'unreadable',
    });
  });
  test('the name of a format is read from the type, else from the end of the name', () => {
    expect(formatOf(new File(['x'], 'a.bin', { type: 'image/x-adobe-dng' }))).toBe('ADOBE-DNG');
    expect(formatOf(new File(['x'], 'a.heif', { type: '' }))).toBe('HEIF');
    expect(formatOf(new Blob(['x']))).toBe('');
    expect(formatOf('a.png')).toBe('');
    expect(whyNot(new File(['x'], 'a.webp', { type: '' }))).toEqual({ kind: 'unreadable' });
  });
});

describe('writing', () => {
  const source = async () => readPicture(fakes.file('cat.png', 'image/png', 400, 200), 4096);

  test('the preview and the file are drawn the same way: cleared, set, and the picture at 0, 0', async () => {
    const picture = await source();
    fakes.calls.length = 0;
    const view = document.createElement('canvas');
    view.width = 100;
    view.height = 100;
    drawCrop(view, picture, WHOLE, 1);
    expect(fakes.calls).toEqual([
      ['setTransform', 1, 0, 0, 1, 0, 0],
      ['clearRect', 0, 0, 100, 100],
      ['setTransform', 0.5, 0, -0, 0.5, -50, 0],
      ['drawImage', 'CANVAS', 0, 0],
    ]);
  });
  test('a PNG with every pixel of the frame, unless a width and a format are asked for', async () => {
    const picture = await source();
    const plain = await writeCrop(picture, WHOLE, 1);
    expect(plain.type).toBe('image/png');
    const small = await writeCrop(picture, WHOLE, 2, {
      width: 100,
      type: 'image/webp',
      quality: 0.8,
    });
    expect(small.type).toBe('image/webp');
    expect(fakes.writes).toEqual([
      { type: 'image/png', quality: undefined, width: 200, height: 200 },
      { type: 'image/webp', quality: 0.8, width: 100, height: 50 },
    ]);
  });
  test('of several formats the first that the browser writes is taken, and a JPEG gets a ground under clear pixels', async () => {
    fakes.canWrite.delete('image/webp');
    const picture = await source();
    fakes.calls.length = 0;
    const file = await writeCrop(picture, WHOLE, 1, {
      type: ['image/webp', 'image/jpeg'],
      background: 'black',
    });
    expect(file.type).toBe('image/jpeg');
    expect(fakes.writes.map((write) => write.type)).toEqual(['image/webp', 'image/jpeg']);
    // Only the second drawing, the one for the JPEG, is filled first
    expect(fakes.calls.filter(([name]) => name === 'fillStyle' || name === 'fillRect')).toEqual([
      ['fillStyle', 'black'],
      ['fillRect', 0, 0, 200, 200],
    ]);
  });
  test('where the browser writes none of them, the PNG it wrote instead is given, and its type says so', async () => {
    fakes.canWrite.delete('image/webp');
    const file = await writeCrop(await source(), WHOLE, 1, { type: 'image/webp' });
    expect(file.type).toBe('image/png');
  });
  test('a canvas that gives nothing, as with a picture of another site read without leave, is an error', async () => {
    fakes.writesNothing = true;
    const picture = await source();
    await expect(writeCrop(picture, WHOLE, 1)).rejects.toThrow('could not be written');
  });
});

describe('without a canvas', () => {
  test('nothing is read and nothing is drawn', async () => {
    const picture = await readPicture(fakes.file('cat.png', 'image/png', 10, 10), 4096);
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });
    fakes.calls.length = 0;
    drawCrop(document.createElement('canvas'), picture, WHOLE, 1);
    expect(fakes.calls).toEqual([]);
    expect(await failure(fakes.file('dog.png', 'image/png', 10, 10))).toEqual({
      kind: 'unreadable',
    });
  });
});
