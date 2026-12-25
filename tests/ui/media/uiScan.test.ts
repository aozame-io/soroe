/** Reading codes, below what is drawn: which reader is taken, which code is meant, and when one counts. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import {
  canRead,
  codeWatch,
  detectorFor,
  inSight,
  readCodes,
  type DetectedCode,
} from '../../../packages/ui/jsx/lib/scan';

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

describe('the codes in sight', () => {
  const video = { width: 1280, height: 720 };
  const box = { width: 300, height: 300 };
  const texts = (...given: Parameters<typeof inSight>): string[] =>
    inSight(...given).map(({ rawValue }) => rawValue);
  test('begin with the one nearest to the middle', () => {
    expect(texts([code('left', 400, 360), code('middle', 660, 350)], video, box)).toEqual([
      'middle',
      'left',
    ]);
    expect(texts([], video, box)).toEqual([]);
  });
  test('are those that show: what the square box cuts off does not count', () => {
    // The box shows 720 of the 1,280 pixels, from 280 to 1,000
    expect(texts([code('cut off', 270, 360), code('in it', 290, 360)], video, box)).toEqual([
      'in it',
    ]);
    // A phone held upright: the box cuts off the top and the bottom
    expect(texts([code('above', 360, 270)], { width: 720, height: 1280 }, box)).toEqual([]);
  });
  test('count without a place, and before the box is drawn', () => {
    expect(texts([{ rawValue: 'a', format: 'qr_code' }], video, box)).toEqual(['a']);
    expect(texts([code('b', 10, 10)], video, { width: 0, height: 0 })).toEqual(['b']);
  });
});

describe('a code counts', () => {
  const qr = code('one', 0, 0);
  const two = code('two', 0, 0);
  /** What counts, look by look. */
  const watch = (): ((now: number, ...seen: DetectedCode[]) => string | undefined) => {
    const newOf = codeWatch();
    return (now, ...seen) => newOf(seen, now)?.rawValue;
  };
  test('once while it stays in sight, and again once it was gone for 2 seconds', () => {
    const at = watch();
    expect(at(0, qr)).toBe('one');
    for (let now = 100; now < 5000; now += 100) expect(at(now, qr)).toBeUndefined();
    // Lost for a moment, as a hand shakes
    expect(at(5000)).toBeUndefined();
    expect(at(6000, qr)).toBeUndefined();
    expect(at(7000)).toBeUndefined();
    expect(at(8100, qr)).toBe('one');
  });
  test('once beside another one, also when the hand shakes between the two', () => {
    const at = watch();
    expect(at(0, qr, two)).toBe('one');
    expect(at(120, two, qr)).toBe('two');
    for (let now = 240; now < 5000; now += 240) {
      expect(at(now, qr, two)).toBeUndefined();
      expect(at(now + 120, two, qr)).toBeUndefined();
    }
    // Each look finds only one of them
    for (let now = 5040; now < 9000; now += 240) {
      expect(at(now, qr)).toBeUndefined();
      expect(at(now + 120, two)).toBeUndefined();
    }
  });
  test('once when it moves to the side for long, and back to the middle', () => {
    const at = watch();
    expect(at(0, qr)).toBe('one');
    expect(at(100, two, qr)).toBe('two');
    for (let now = 200; now < 5000; now += 100) expect(at(now, two, qr)).toBeUndefined();
    expect(at(5000, qr, two)).toBeUndefined();
  });
  test('once when the reader is slower than 2 seconds', () => {
    const at = watch();
    expect(at(0, qr)).toBe('one');
    expect(at(3000, qr)).toBeUndefined();
    expect(at(6000, qr)).toBeUndefined();
  });
  test('at once when it is another one, or the same text as another kind', () => {
    const at = watch();
    expect(at(0, qr)).toBe('one');
    expect(at(10, two)).toBe('two');
    expect(at(20, code('two', 0, 0, 'code_128'))).toBe('two');
  });
  test('only when it is read twice the same, for kinds that are easily misread', () => {
    const at = watch();
    const itf = (text: string): DetectedCode => code(text, 0, 0, 'itf');
    expect(at(0, itf('12'))).toBeUndefined();
    expect(at(100, itf('1234'))).toBeUndefined();
    expect(at(200, itf('1234'))).toBe('1234');
    expect(at(300, itf('1234'))).toBeUndefined();
  });
});
