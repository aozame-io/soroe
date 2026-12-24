/** Reading codes, below what is drawn: which reader is taken, which code is meant, and when one counts. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import {
  aimedAt,
  canRead,
  codeWatch,
  detectorFor,
  readCodes,
  type DetectedCode,
} from '../../packages/ui/jsx/lib/scan';

const code = (rawValue: string, x: number, y: number, format = 'qr_code'): DetectedCode => ({
  rawValue,
  format,
  cornerPoints: [
    { x: x - 10, y: y - 10 },
    { x: x + 10, y: y - 10 },
    { x: x + 10, y: y + 10 },
    { x: x - 10, y: y + 10 },
  ],
});

/** A browser that reads these kinds. */
const browserReads = (kinds: string[]): unknown[] => {
  const asked: unknown[] = [];
  class BarcodeDetector {
    static getSupportedFormats = async (): Promise<string[]> => kinds;
    constructor(options: unknown) {
      asked.push(options);
    }
    detect = async (): Promise<DetectedCode[]> => [code('from the browser', 0, 0)];
  }
  Object.assign(globalThis, { BarcodeDetector });
  return asked;
};
afterEach(() => {
  Reflect.deleteProperty(globalThis, 'BarcodeDetector');
});
const own = { detect: async () => [code('from the app', 0, 0)] };
const said = async (options: Parameters<typeof detectorFor>[0]): Promise<string | undefined> => {
  const detector = await detectorFor(options);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この試験の読み手は画像を見ない
  const [first] = await detector.detect({} as ImageBitmap);
  return first?.rawValue;
};

describe('the reader', () => {
  test('is the one of the browser where it knows all kinds: nothing is loaded', async () => {
    const asked = browserReads(['ean_13', 'qr_code', 'aztec']);
    const loadDetector = mock(() => own);
    expect(await said({ kinds: ['qr_code', 'ean_13'], loadDetector })).toBe('from the browser');
    expect(loadDetector).not.toHaveBeenCalled();
    expect(asked).toEqual([{ formats: ['ean_13', 'qr_code'] }]);
  });
  test('is the one of the app where the browser has none, or lacks a kind', async () => {
    const loadDetector = mock(() => own);
    expect(await said({ kinds: ['qr_code'], loadDetector })).toBe('from the app');
    expect(loadDetector).toHaveBeenCalledWith(['qr_code']);
    browserReads(['qr_code']);
    expect(await said({ kinds: ['qr_code', 'pdf417'], loadDetector })).toBe('from the app');
  });
  test('is what the browser knows when the app has none', async () => {
    const asked = browserReads(['qr_code']);
    expect(await said({ kinds: ['qr_code', 'pdf417'] })).toBe('from the browser');
    expect(asked).toEqual([{ formats: ['qr_code'] }]);
  });
  test('of a Mac reads a upc_a as an ean_13, so both are asked for as one', async () => {
    const asked = browserReads(['ean_13', 'ean_8', 'upc_e', 'code_128', 'qr_code']);
    expect(await said({ kinds: ['upc_a'], loadDetector: () => own })).toBe('from the browser');
    expect(asked).toEqual([{ formats: ['ean_13'] }]);
  });
  test('is missing: a browser without it, or with it and no kinds', async () => {
    expect(canRead({})).toBe(false);
    expect(canRead({ loadDetector: () => own })).toBe(true);
    await expect(detectorFor({})).rejects.toThrow('reads no codes');
    browserReads([]);
    expect(canRead({})).toBe(true);
    await expect(detectorFor({})).rejects.toThrow('reads no codes');
  });
});

describe('the codes in a picture', () => {
  test('are their text and kind. What was opened for it is closed, also when reading fails', async () => {
    const close = mock(() => undefined);
    const real = globalThis.createImageBitmap;
    Object.assign(globalThis, { createImageBitmap: async () => ({ close }) });
    try {
      expect(await readCodes(new Blob(['x']), { loadDetector: () => own })).toEqual([
        { text: 'from the app', kind: 'qr_code' },
      ]);
      expect(close).toHaveBeenCalledTimes(1);
      const broken = { detect: () => Promise.reject(new Error('no')) };
      expect(await readCodes(new Blob(['x']), { loadDetector: () => broken }).catch(String)).toBe(
        'Error: no',
      );
      expect(close).toHaveBeenCalledTimes(2);
      // One that the app opened stays open
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 使うのは close だけ
      const given = { close } as unknown as ImageBitmap;
      await readCodes(given, { loadDetector: () => own });
      expect(close).toHaveBeenCalledTimes(2);
    } finally {
      Object.assign(globalThis, { createImageBitmap: real });
    }
  });
});

describe('the code that is meant', () => {
  const video = { width: 1280, height: 720 };
  const box = { width: 300, height: 300 };
  test('is the one nearest to the middle', () => {
    expect(aimedAt([code('left', 400, 360), code('middle', 660, 350)], video, box)?.rawValue).toBe(
      'middle',
    );
    expect(aimedAt([], video, box)).toBeUndefined();
  });
  test('is one that shows: what the square box cuts off does not count', () => {
    // The box shows 720 of the 1,280 pixels, from 280 to 1,000
    expect(aimedAt([code('cut off', 270, 360)], video, box)).toBeUndefined();
    expect(aimedAt([code('in it', 290, 360)], video, box)?.rawValue).toBe('in it');
    // A phone held upright: the box cuts off the top and the bottom
    const upright = { width: 720, height: 1280 };
    expect(aimedAt([code('above', 360, 270)], upright, box)).toBeUndefined();
  });
  test('counts without a place, and before the box is drawn', () => {
    expect(aimedAt([{ rawValue: 'a', format: 'qr_code' }], video, box)?.rawValue).toBe('a');
    expect(aimedAt([code('b', 10, 10)], video, { width: 0, height: 0 })?.rawValue).toBe('b');
  });
});

describe('a code counts', () => {
  const qr = code('one', 0, 0);
  test('once while it stays in sight, and again once it was gone for 2 seconds', () => {
    const isNew = codeWatch();
    expect(isNew(qr, 0)).toBe(true);
    for (let now = 100; now < 5000; now += 100) expect(isNew(qr, now)).toBe(false);
    // Lost for a moment, as a hand shakes
    expect(isNew(undefined, 5000)).toBe(false);
    expect(isNew(qr, 6000)).toBe(false);
    expect(isNew(undefined, 7000)).toBe(false);
    expect(isNew(qr, 8100)).toBe(true);
  });
  test('at once when it is another one, or the same text as another kind', () => {
    const isNew = codeWatch();
    expect(isNew(qr, 0)).toBe(true);
    expect(isNew(code('two', 0, 0), 10)).toBe(true);
    expect(isNew(code('two', 0, 0, 'code_128'), 20)).toBe(true);
  });
  test('only when it is read twice the same, for kinds that are easily misread', () => {
    const isNew = codeWatch();
    const itf = (text: string): DetectedCode => code(text, 0, 0, 'itf');
    expect(isNew(itf('12'), 0)).toBe(false);
    expect(isNew(itf('1234'), 100)).toBe(false);
    expect(isNew(itf('1234'), 200)).toBe(true);
    expect(isNew(itf('1234'), 300)).toBe(false);
  });
});
