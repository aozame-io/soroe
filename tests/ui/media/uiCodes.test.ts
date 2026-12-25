/** QrCode and Barcode, their reasons for no code, and the same as files. */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');
const { jsx } = await import('../../../vendor/preact');

afterEach(clear);

const drawing = (): SVGElement => one('svg') as unknown as SVGElement;
const boxOf = (el: Element): number[] => (el.getAttribute('viewBox') ?? '').split(' ').map(Number);

describe('QrCode', () => {
  test('is a picture with a name, black on white, with an edge of four cells', () => {
    draw(ui.QrCode, { value: 'https://example.com/menu', label: 'Menu' });
    expect(drawing().getAttribute('role')).toBe('img');
    expect(drawing().getAttribute('aria-label')).toBe('Menu');
    // 24 bytes at level M are version 2: 25 cells
    expect(boxOf(drawing())).toEqual([0, 0, 33, 33]);
    expect(drawing().getAttribute('width')).toBe('160');
    expect(one('rect').getAttribute('fill')).toBe('#fff');
    expect(one('path').getAttribute('d')).toStartWith('M4 4h7v1h-7z');
    expect(one('path').getAttribute('fill')).toBe('#000');
  });

  test('has a name of its own, and takes the size and the edge', () => {
    draw(ui.QrCode, { value: 'A', width: 80, margin: 0 });
    expect(drawing().getAttribute('aria-label')).toBe('QR code');
    expect(boxOf(drawing())).toEqual([0, 0, 21, 21]);
    expect(drawing().getAttribute('height')).toBe('80');
  });

  test('a logo makes it as strong as it can be, and is hidden from screen readers', () => {
    draw(ui.QrCode, { value: 'https://example.com/menu', logo: jsx('b', { children: 'S' }) });
    // The same text at level H needs version 3
    expect(boxOf(drawing())).toEqual([0, 0, 37, 37]);
    const logo = one('[aria-hidden="true"]');
    expect(logo.textContent).toBe('S');
    // A quarter of the 29 cells
    expect(logo.style.width).toBe('19.59%');
    expect(logo.style.background).toBe('#fff');
    expect(logo.style.color).toBe('#000');
  });

  test.each([false, true, null, undefined, ''])('a logo of %p is no logo', (logo) => {
    draw(ui.QrCode, { value: 'https://example.com/menu', logo });
    expect(boxOf(drawing())).toEqual([0, 0, 33, 33]);
    expect(all('[aria-hidden="true"]')).toHaveLength(0);
  });

  test('says why there is no code', () => {
    draw(ui.QrCode, { value: '' });
    expect(all('svg')).toHaveLength(0);
    expect(one('span').textContent).toBe('There is nothing to make a code of yet.');
    draw(ui.QrCode, { value: 'a'.repeat(3000), errors: { tooLong: 'Shorter, please.' } });
    expect(one('span').textContent).toBe('Shorter, please.');
    expect(ui.qrCodeError('')).toBe('empty');
    expect(ui.qrCodeError('a'.repeat(2331))).toBeUndefined();
    expect(ui.qrCodeError('a'.repeat(2332))).toBe('tooLong');
    expect(ui.qrCodeError('a'.repeat(2332), 'L')).toBeUndefined();
  });
});

describe('Barcode', () => {
  test('puts the digits of a product under their bars, and works out the last one', () => {
    draw(ui.Barcode, { value: '490123456789', kind: 'ean_13' as const });
    expect(drawing().getAttribute('aria-label')).toBe('Barcode 4901234567894');
    // 95 units of bars, 11 and 7 beside them, two pixels each
    expect(boxOf(drawing())[2]).toBe(226);
    expect(one('text').textContent).toBe('4901234567894');
    expect(one('text').getAttribute('x')?.split(' ')).toHaveLength(13);
    expect(one('text').style.fontSize).toBe('20px');
  });

  test.each([
    ['ean_8', '4912345', '49123456', 8],
    ['upc_a', '01234567890', '012345678905', 12],
    ['code_128', 'a\tb', 'a b', 1],
    ['itf', '1234', '1234', 1],
  ] as const)('%s shows its value', (kind, value, shown, places) => {
    draw(ui.Barcode, { value, kind });
    expect(one('text').textContent).toBe(shown);
    expect(one('text').getAttribute('x')?.split(' ')).toHaveLength(places);
  });

  test.each([
    ['en', 'Barcode M-1', 'QR code'],
    ['ja', 'バーコード M-1', 'QRコード'],
    ['zh-Hans', '条形码 M-1', '二维码'],
  ])('in %s, it and the QR code have a name of that language', async (locale, bars, square) => {
    draw(ui.UiProvider, {
      locale,
      words: { en, ja, 'zh-Hans': zhHans },
      children: [
        jsx(ui.Barcode, { value: 'M-1' }, 'bars'),
        jsx(ui.QrCode, { value: 'M-1' }, 'square'),
      ],
    });
    await flush(60);
    expect(all('svg').map((svg) => svg.getAttribute('aria-label'))).toEqual([bars, square]);
  });

  test('without the value it is as high as its bars and the edge', () => {
    draw(ui.Barcode, { value: 'M-1', height: 32, barWidth: 1, showValue: false });
    expect(all('text')).toHaveLength(0);
    expect(drawing().getAttribute('height')).toBe('40');
  });

  test.each([
    ['', 'ean_13', 'empty'],
    ['49O1', 'ean_13', 'characters'],
    ['abc', 'code_39', 'characters'],
    ['日本', 'code_128', 'characters'],
    // One end without the other
    ['A123', 'codabar', 'characters'],
    ['123', 'ean_8', 'length'],
    ['123', 'itf', 'length'],
    ['4901234567893', 'ean_13', 'checkDigit'],
    ['4901234567894', 'ean_13', undefined],
    ['a'.repeat(80), 'code_128', undefined],
    ['a'.repeat(81), 'code_128', 'tooLong'],
  ] as const)('%p as %s: %p', (value, kind, reason) => {
    expect(ui.barcodeError(value, kind)).toBe(reason);
    draw(ui.Barcode, { value, kind });
    expect(all('svg')).toHaveLength(reason === undefined ? 1 : 0);
  });
});

describe('as a file', () => {
  test('the SVG has the size, the white page and the value as text', () => {
    const svg = ui.barcodeSvg('a<&>b');
    expect(svg).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" width="');
    expect(svg).toContain('<path fill="#fff" d="M0 0h');
    expect(svg).toContain('>a&lt;&amp;&gt;b</text>');
    expect(ui.qrCodeSvg('a', { width: 300, margin: 2 })).toContain(
      'width="300" height="300" viewBox="0 0 25 25"',
    );
  });

  test('throws where there is no code', () => {
    expect(() => ui.qrCodeSvg('')).toThrow('empty');
    expect(() => ui.barcodeSvg('1', { kind: 'itf' })).toThrow('length');
  });

  /** happy-dom loads no pictures and draws nothing: this one says that it did, or that it could not. */
  const standInImage = (event: 'load' | 'error'): (() => void) => {
    const real = globalThis.Image;
    class Loaded extends EventTarget {
      set src(_: string) {
        queueMicrotask(() => {
          this.dispatchEvent(new Event(event));
        });
      }
    }
    Object.assign(globalThis, { Image: Loaded });
    return () => {
      Object.assign(globalThis, { Image: real });
    };
  };

  test('the PNG has a whole number of pixels for each cell', async () => {
    const putBack = standInImage('load');
    const sizes: number[][] = [];
    const context = spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const written = spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(
      this: HTMLCanvasElement,
      done,
    ) {
      sizes.push([this.width, this.height]);
      done(sizes.length === 1 ? new Blob(['x'], { type: 'image/png' }) : null);
    });
    const file = await ui.codeImage(ui.qrCodeSvg('a'), 1000);
    expect(file.type).toBe('image/png');
    // 29 cells: 35 pixels each
    expect(sizes).toEqual([[1015, 1015]]);
    const [second] = await Promise.allSettled([ui.codeImage(ui.qrCodeSvg('a'))]);
    expect(second.status).toBe('rejected');
    written.mockRestore();
    context.mockRestore();
    putBack();
  });

  test('says when the drawing does not load', async () => {
    const putBack = standInImage('error');
    const [result] = await Promise.allSettled([ui.codeImage(ui.qrCodeSvg('a'))]);
    expect(result.status).toBe('rejected');
    putBack();
  });
});
