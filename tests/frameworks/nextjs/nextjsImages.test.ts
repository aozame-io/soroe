/**
 * Static image imports in the Next.js adapter: the sizes read from image headers, and the plugin
 * that turns `import logo from './logo.png'` into `{ src, width, height, blurDataURL }`.
 */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { imageSize } from '../../../src/compile/frameworks/nextjs/imageSize';
import nextPlugin from '../../../src/compile/frameworks/nextjs/plugin';

/** `length` zero bytes with `parts` written at their offsets. */
function bytes(length: number, parts: [number, number[] | string][]): Uint8Array {
  const out = new Uint8Array(length);
  parts.forEach(([at, value]) => {
    out.set(typeof value === 'string' ? new TextEncoder().encode(value) : value, at);
  });
  return out;
}

const u32be = (n: number): number[] => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16le = (n: number): number[] => [n & 255, n >>> 8];
const u32le = (n: number): number[] => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, n >>> 24];

const PNG = bytes(24, [
  [0, [0x89]],
  [1, 'PNG'],
  [16, u32be(640)],
  [20, u32be(480)],
]);

describe('imageSize', () => {
  test('reads the header of each format', () => {
    expect(imageSize(PNG)).toEqual({ width: 640, height: 480 });
    expect(
      imageSize(
        bytes(10, [
          [0, 'GIF89a'],
          [6, u16le(3)],
          [8, u16le(4)],
        ]),
      ),
    ).toEqual({ width: 3, height: 4 });
    expect(
      imageSize(
        bytes(26, [
          [0, 'BM'],
          [18, u32le(5)],
          [22, u32le(-6 >>> 0)],
        ]),
      ),
    ).toEqual({ width: 5, height: 6 });
    expect(
      imageSize(
        bytes(8, [
          [0, [0, 0, 1, 0]],
          [6, [0, 32]],
        ]),
      ),
    ).toEqual({ width: 256, height: 32 });
    const jpeg = bytes(30, [
      [0, [0xff, 0xd8]],
      [2, [0xff, 0xe0, 0, 4, 0, 0]],
      [8, [0xff, 0xc0, 0, 17, 8, 0, 20, 0, 10]],
    ]);
    expect(imageSize(jpeg)).toEqual({ width: 10, height: 20 });
    expect(
      imageSize(
        bytes(30, [
          [0, [0xff, 0xd8]],
          [2, [0x00]],
        ]),
      ),
    ).toBeUndefined();
    expect(imageSize(bytes(12, [[0, [0xff, 0xd8]]]))).toBeUndefined();
    const webp = (chunk: string, parts: [number, number[]][]): Uint8Array =>
      bytes(32, [[0, 'RIFF'], [8, 'WEBP'], [12, chunk], ...parts]);
    expect(
      imageSize(
        webp('VP8 ', [
          [26, u16le(7)],
          [28, u16le(9)],
        ]),
      ),
    ).toEqual({ width: 7, height: 9 });
    expect(imageSize(webp('VP8L', [[21, u32le((15 << 14) | 11)]]))).toEqual({
      width: 12,
      height: 16,
    });
    expect(
      imageSize(
        webp('VP8X', [
          [24, u32le(99)],
          [27, u32le(49)],
        ]),
      ),
    ).toEqual({ width: 100, height: 50 });
    expect(imageSize(webp('ALPH', []))).toBeUndefined();
    const avif = bytes(40, [
      [4, 'ftyp'],
      [8, 'avif'],
      [20, 'ispe'],
      [28, u32be(300)],
      [32, u32be(200)],
    ]);
    expect(imageSize(avif)).toEqual({ width: 300, height: 200 });
    expect(imageSize(bytes(16, [[4, 'ftyp']]))).toBeUndefined();
    // Truncated: no size
    expect(
      imageSize(
        bytes(8, [
          [0, [0x89]],
          [1, 'PNG'],
        ]),
      ),
    ).toBeUndefined();
  });

  test('SVG: width / height in px, or the viewBox', () => {
    const svg = (attrs: string): Uint8Array =>
      new TextEncoder().encode(`<?xml?><svg ${attrs}></svg>`);
    expect(imageSize(svg('width="24" height="16px"'))).toEqual({ width: 24, height: 16 });
    expect(imageSize(svg('viewBox="0 0 40 20"'))).toEqual({ width: 40, height: 20 });
    expect(imageSize(svg('width="80" viewBox="0,0,40,20"'))).toEqual({ width: 80, height: 40 });
    expect(imageSize(svg("height='10' viewBox='0 0 40 20'"))).toEqual({ width: 20, height: 10 });
    expect(imageSize(svg('width="50%"'))).toBeUndefined();
    expect(imageSize(svg('viewBox="0 0 1 0"'))).toBeUndefined();
    expect(imageSize(new TextEncoder().encode('plain text'))).toBeUndefined();
  });
});

describe('static image imports', () => {
  test('become { src, width, height, blurDataURL } like Next.js', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-next-image-'));
    try {
      await Bun.write(join(dir, 'logo.png'), PNG);
      await Bun.write(join(dir, 'icon.svg'), '<svg viewBox="0 0 8 4"></svg>');
      await Bun.write(join(dir, 'broken.png'), 'not an image');
      await Bun.write(
        join(dir, 'entry.ts'),
        [
          "import logo from './logo.png';",
          "import icon from './icon.svg';",
          "import broken from './broken.png';",
          "import './style.css';",
          'export { logo, icon, broken };',
        ].join('\n'),
      );
      await Bun.write(join(dir, 'style.css'), "a { background: url('./logo.png'); }");
      const out = join(dir, 'out');
      const result = await Bun.build({
        entrypoints: [join(dir, 'entry.ts')],
        outdir: out,
        plugins: [nextPlugin],
        root: dir,
      });
      expect(result.logs).toEqual([]);
      const mod = (await import(join(out, 'entry.js'))) as Record<string, Record<string, unknown>>;
      expect(mod['logo']).toMatchObject({ width: 640, height: 480 });
      expect(String(mod['logo']?.['src'])).toMatch(/logo-\w+\.png$/u);
      expect(mod['logo']?.['blurDataURL']).toBe(mod['logo']?.['src']);
      expect(mod['icon']).toMatchObject({ width: 8, height: 4 });
      expect(mod['broken']).toMatchObject({ width: undefined, height: undefined });
      // CSS url() keeps the file itself
      const css = result.outputs.find((o) => o.path.endsWith('.css'));
      expect(await css?.text()).toContain('url("data:image/png;base64,');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
