/** The color of a cover in Soroe UI: which color a picture is mostly of, and reading it in a browser. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { clear, draw } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { backdropOf, contrast, cssOf, luminance, mainColor } =
  await import('../../../packages/ui/jsx/lib/coverColor');

afterEach(clear);

/** Pixels in a row: each color as many times as asked. */
const pixels = (...parts: [number, [number, number, number, number?]][]): number[] =>
  parts.flatMap(([times, [r, g, b, a = 255]]) =>
    Array.from({ length: times }, () => [r, g, b, a]).flat(),
  );

describe('the color of a cover', () => {
  test('is the hue that most of its colorful pixels have, not a mix of all of them', () => {
    expect(
      mainColor(pixels([6, [90, 40, 130]], [3, [120, 220, 200]], [2, [240, 230, 130]])),
    ).toEqual([90, 40, 130]);
    // Close shades of one hue count together, as their mean
    expect(mainColor(pixels([2, [200, 20, 20]], [2, [220, 40, 40]], [3, [20, 20, 200]]))).toEqual([
      210, 30, 30,
    ]);
  });
  test('does not count gray, white, black or see-through pixels while there is a color', () => {
    expect(
      mainColor(
        pixels([9, [255, 255, 255]], [5, [0, 0, 0]], [4, [0, 0, 255, 0]], [2, [10, 160, 60]]),
      ),
    ).toEqual([10, 160, 60]);
  });
  test('of a picture without colors is the mean of it, and of no pixels there is none', () => {
    expect(mainColor(pixels([1, [100, 100, 100]], [1, [200, 200, 200]]))).toEqual([150, 150, 150]);
    expect(mainColor(pixels([3, [9, 9, 9, 0]]))).toBeUndefined();
    expect(mainColor([])).toBeUndefined();
  });
  test('every hue has its place on the circle', () => {
    const hues: [number, number, number][] = [
      [200, 0, 0],
      [200, 200, 0],
      [0, 200, 0],
      [0, 200, 200],
      [0, 0, 200],
      [200, 0, 200],
      [200, 0, 100],
    ];
    hues.forEach((hue) => {
      expect(mainColor(pixels([3, hue], [2, [128, 128, 128]]))).toEqual(hue);
    });
  });
  test('as a backdrop it is dark, and stays as it is when it is dark already', () => {
    expect(backdropOf([10, 0, 30])).toEqual([10, 0, 30]);
    const yellow = backdropOf([255, 200, 0]);
    expect(luminance(yellow)).toBeLessThan(0.065);
    expect(yellow[0]).toBeGreaterThan(yellow[1]);
    expect(yellow[2]).toBe(0);
    expect(cssOf([1, 20, 255])).toBe('rgb(1 20 255)');
  });
  test('contrast is counted as WCAG does', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrast([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 5);
    // The known pair: #767676 on white is just 4.5
    expect(contrast([0x76, 0x76, 0x76], [255, 255, 255])).toBeCloseTo(4.54, 2);
    expect(contrast([9, 9, 9], [9, 9, 9])).toBe(1);
  });
});

describe('useCoverBackdrop', () => {
  type Seen = { color?: string | undefined; draws: number };
  function Probe({ src, seen }: { src: string | undefined; seen: Seen }) {
    seen.color = ui.useCoverBackdrop(src);
    seen.draws += 1;
    return null;
  }
  /** The pictures that were made, to say that they are read. */
  const made: HTMLImageElement[] = [];
  const RealImage = Reflect.get(globalThis, 'Image') as unknown;
  const fakeImages = (): void => {
    made.length = 0;
    // `new Image()` gives what the function returns
    Reflect.set(globalThis, 'Image', function Image() {
      const image = document.createElement('img');
      made.push(image);
      return image;
    });
  };
  /** A canvas that gives these pixels, or cannot be read. */
  const canvasGives = (data: number[] | 'tainted' | 'none'): (() => void) => {
    const real: unknown = Reflect.get(HTMLCanvasElement.prototype, 'getContext');
    Reflect.set(HTMLCanvasElement.prototype, 'getContext', () =>
      data === 'none'
        ? null
        : {
            drawImage: () => undefined,
            getImageData: () => {
              if (data === 'tainted') throw new Error('tainted');
              return { data };
            },
          },
    );
    return () => {
      Reflect.set(HTMLCanvasElement.prototype, 'getContext', real);
    };
  };
  afterEach(() => {
    Reflect.set(globalThis, 'Image', RealImage);
  });

  test('gives a dark color of the cover once the picture is read, and asks to read it with CORS', async () => {
    fakeImages();
    const restore = canvasGives(pixels([4, [255, 200, 0]]));
    const seen: Seen = { draws: 0 };
    draw(Probe, { src: '/a.png', seen });
    await flush(60);
    expect(seen.color).toBeUndefined();
    expect([made[0]?.crossOrigin, made[0]?.getAttribute('src')]).toEqual(['anonymous', '/a.png']);
    made[0]?.dispatchEvent(new Event('load'));
    await flush(60);
    expect(seen.color).toBe(cssOf(backdropOf([255, 200, 0])));
    // Another cover: no color until that one is read
    draw(Probe, { src: '/b.png', seen });
    await flush(60);
    expect(seen.color).toBeUndefined();
    // The first picture is no longer listened to
    made[0]?.dispatchEvent(new Event('load'));
    await flush(60);
    expect(seen.color).toBeUndefined();
    restore();
  });
  test('gives none for a picture that may not be read, where there is no canvas, and without a cover', async () => {
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ確かめる
    for (const kind of ['tainted', 'none'] as const) {
      fakeImages();
      const restore = canvasGives(kind);
      const seen: Seen = { draws: 0 };
      draw(Probe, { src: `/${kind}.png`, seen });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush(60);
      made[0]?.dispatchEvent(new Event('load'));
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush(60);
      expect(seen.color).toBeUndefined();
      restore();
      clear();
    }
    fakeImages();
    const seen: Seen = { draws: 0 };
    draw(Probe, { src: undefined, seen });
    await flush(60);
    expect([seen.color, made.length]).toEqual([undefined, 0]);
  });
});
