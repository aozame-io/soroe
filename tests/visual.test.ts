import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

import { loadConfig } from '../src/config';
import { colourDelta, compareImages } from '../src/imageDiff';
import { decodePng, encodePng, type RgbaImage } from '../src/png';
import {
  checkSnapshot,
  countByStatus,
  defaultMissing,
  isVisualFailure,
  platformDir,
  snapshotFile,
  summaryMarkdown,
  writeReport,
  type SnapshotOptions,
  type VisualResult,
} from '../src/visual';
import { mergeVisualSettings, toVisualSettings } from '../src/visualSettings';

const work = await mkdtemp(join(tmpdir(), 'wc-visual-'));
afterAll(() => rm(work, { recursive: true, force: true }));

/** A `width`×`height` image filled with one colour, with optional single-pixel overrides. */
function solid(
  width: number,
  height: number,
  rgba: [number, number, number, number],
  pixels: Record<string, [number, number, number, number]> = {},
): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) data.set(pixels[`${String(x)},${String(y)}`] ?? rgba, (y * width + x) * 4);
  return { width, height, data };
}

/** Hand-made PNG: one filter type per row, so every unfilter path is exercised. */
function filteredPng(width: number, rows: number[][], channels: number, colourType: number): Uint8Array {
  const stride = width * channels;
  const raw: number[] = [];
  rows.forEach((row, y) => {
    const type = y % 5;
    raw.push(type);
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? (row[x - channels] ?? 0) : 0;
      const b = y > 0 ? (rows[y - 1]?.[x] ?? 0) : 0;
      const c = x >= channels && y > 0 ? (rows[y - 1]?.[x - channels] ?? 0) : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const pred = [0, a, b, (a + b) >> 1, paeth][type] ?? 0;
      raw.push(((row[x] ?? 0) - pred) & 0xff);
    }
  });
  const ihdr = new Uint8Array(13);
  new DataView(ihdr.buffer).setUint32(0, width);
  new DataView(ihdr.buffer).setUint32(4, rows.length);
  ihdr.set([8, colourType, 0, 0, 0], 8);
  const chunk = (type: string, body: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + body.length);
    new DataView(out.buffer).setUint32(0, body.length);
    out.set(new TextEncoder().encode(type), 4);
    out.set(body, 8);
    return out;
  };
  return Buffer.concat([
    Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
    chunk('IHDR', ihdr),
    chunk('tEXt', new TextEncoder().encode('Comment\0ignored')),
    chunk('IDAT', deflateSync(Uint8Array.from(raw))),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

describe('PNG codec', () => {
  test('decodes a Chrome screenshot (RGB) and round-trips through the encoder', async () => {
    const bytes = await Bun.file(join(import.meta.dir, 'fixtures/badge.png')).bytes();
    const image = decodePng(bytes);
    expect([image.width, image.height]).toEqual([80, 54]);
    expect(image.data.length).toBe(80 * 54 * 4);
    expect(image.data[3]).toBe(255);
    const again = decodePng(encodePng(image));
    expect(again).toEqual(image);
  });

  test('undoes every filter type', () => {
    const rows = Array.from({ length: 10 }, (_, y) =>
      Array.from({ length: 4 * 3 }, (_, x) => (x * 37 + y * 91) % 256),
    );
    const image = decodePng(filteredPng(4, rows, 3, 2));
    expect(image.width).toBe(4);
    expect(image.height).toBe(10);
    for (let y = 0; y < 10; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        const at = (y * 4 + x) * 4;
        expect([...image.data.subarray(at, at + 4)]).toEqual([
          rows[y]?.[x * 3],
          rows[y]?.[x * 3 + 1],
          rows[y]?.[x * 3 + 2],
          255,
        ]);
      }
    }
  });

  test('expands grey and grey+alpha to RGBA', () => {
    expect([...decodePng(filteredPng(1, [[90]], 1, 0)).data]).toEqual([90, 90, 90, 255]);
    expect([...decodePng(filteredPng(1, [[90, 7]], 2, 4)).data]).toEqual([90, 90, 90, 7]);
  });

  test('rejects what it does not read', () => {
    expect(() => decodePng(new Uint8Array(16))).toThrow('bad signature');
    const sixteenBit = filteredPng(1, [[1, 2, 3]], 3, 2);
    sixteenBit[24] = 16; // bit depth in IHDR
    expect(() => decodePng(sixteenBit)).toThrow('only 8-bit');
  });
});

describe('compareImages', () => {
  const white: [number, number, number, number] = [255, 255, 255, 255];

  test('identical images have no difference', () => {
    const r = compareImages(solid(3, 2, white), solid(3, 2, white));
    expect(r).toMatchObject({ diffPixels: 0, diffRatio: 0, sameSize: true });
    expect([r.diff.width, r.diff.height]).toEqual([3, 2]);
  });

  test('counts and paints changed pixels', () => {
    const r = compareImages(solid(2, 2, white), solid(2, 2, white, { '1,0': [0, 0, 0, 255] }));
    expect(r.diffPixels).toBe(1);
    expect(r.diffRatio).toBe(0.25);
    expect([...r.diff.data.subarray(4, 8)]).toEqual([255, 0, 64, 255]);
    // unchanged pixels are a faded grey, not red
    expect(r.diff.data[0]).toBeGreaterThan(200);
  });

  test('threshold ignores faint differences', () => {
    const faint = solid(1, 1, [250, 250, 250, 255]);
    expect(compareImages(solid(1, 1, white), faint, 0.1).diffPixels).toBe(0);
    expect(compareImages(solid(1, 1, white), faint, 0).diffPixels).toBe(1);
  });

  test('transparent pixels count as white', () => {
    expect(compareImages(solid(1, 1, [0, 0, 0, 0]), solid(1, 1, white), 0).diffPixels).toBe(0);
    expect(colourDelta([255, 255, 255], [0, 0, 0])).toBeGreaterThan(30_000);
  });

  test('area that only one image has is a difference', () => {
    const r = compareImages(solid(2, 1, white), solid(2, 2, white));
    expect(r).toMatchObject({ sameSize: false, diffPixels: 2, diffRatio: 0.5 });
    expect(compareImages(solid(0, 0, white), solid(0, 0, white)).diffRatio).toBe(0);
  });
});

describe('visual settings', () => {
  test('keeps valid values and drops the rest', () => {
    expect(
      toVisualSettings({
        disable: false,
        viewports: [375, { width: 800, height: 600 }, { width: 0 }, 'x'],
        delay: 50,
        threshold: 3,
        maxDiffPixels: 10.4,
        maxDiffPixelRatio: 0.01,
        mask: ['.clock'],
        unknown: true,
      }),
    ).toEqual({
      disable: false,
      viewports: [
        { width: 375, height: 768 },
        { width: 800, height: 600 },
      ],
      delay: 50,
      threshold: 1,
      maxDiffPixels: 10,
      maxDiffPixelRatio: 0.01,
      mask: ['.clock'],
    });
    expect(toVisualSettings({ delay: -1, viewports: [], mask: [1] })).toEqual({});
    expect(toVisualSettings(false)).toEqual({ disable: true });
    expect(toVisualSettings('nope')).toEqual({});
  });

  test('later layers win, missing keys are inherited', () => {
    expect(
      mergeVisualSettings({ threshold: 0.2, delay: 10 }, { delay: 0 }, { mask: ['a'] }),
    ).toEqual({ threshold: 0.2, delay: 0, mask: ['a'] });
  });

  test('config: defaults, folders relative to the root', async () => {
    const root = join(import.meta.dir, '../examples/react');
    const plain = await loadConfig(root);
    expect(plain.visual).toEqual({});
    expect(plain.visualDir).toBe(join(root, '__visual__'));
    expect(plain.visualReportDir).toBe(join(root, 'catalog-visual-report'));
    const custom = await loadConfig(root, {
      visual: { dir: 'shots', reportDir: '/tmp/report', threshold: 0.3 },
    });
    expect(custom.visual).toEqual({ threshold: 0.3 });
    expect(custom.visualDir).toBe(join(root, 'shots'));
    expect(custom.visualReportDir).toBe('/tmp/report');
  });
});

describe('snapshots', () => {
  test('file names and folders', () => {
    expect(snapshotFile('button--primary', { width: 1024, height: 768 })).toBe('button--primary.png');
    expect(snapshotFile('button--primary', { width: 375, height: 667 })).toBe(
      'button--primary@375x667.png',
    );
    expect(platformDir('/x', 'darwin')).toBe(join('/x', 'darwin'));
  });

  test('missing baselines fail only on CI by default', () => {
    expect(defaultMissing({})).toBe('write');
    expect(defaultMissing({ CI: 'true' })).toBe('fail');
    expect(defaultMissing({ CI: 'false' })).toBe('write');
    expect(defaultMissing({ CI: '0' })).toBe('write');
  });

  const white = encodePng(solid(4, 4, [255, 255, 255, 255]));
  const dotted = encodePng(solid(4, 4, [255, 255, 255, 255], { '0,0': [0, 0, 0, 255] }));
  let n = 0;
  const options = (o: Partial<SnapshotOptions> = {}): SnapshotOptions => {
    n += 1;
    return {
      dir: join(work, `case-${String(n)}`, 'base'),
      reportDir: join(work, `case-${String(n)}`, 'report'),
      update: false,
      missing: 'write',
      ...o,
    };
  };

  test('writes a missing baseline, then passes against it', async () => {
    const o = options();
    expect((await checkSnapshot(o, 'a.png', white, {})).status).toBe('new');
    expect(await Bun.file(join(o.dir, 'a.png')).exists()).toBe(true);
    expect(await checkSnapshot(o, 'a.png', white, {})).toMatchObject({
      status: 'passed',
      diffPixels: 0,
    });
  });

  test('missing baseline: fail or skip leaves the baseline folder alone', async () => {
    const failing = options({ missing: 'fail' });
    const r = await checkSnapshot(failing, 'a.png', white, {});
    expect(r.status).toBe('missing');
    expect(r.message).toContain('--update');
    expect(await Bun.file(join(failing.reportDir, 'images/a.actual.png')).exists()).toBe(true);
    expect(await Bun.file(join(failing.dir, 'a.png')).exists()).toBe(false);

    const skipping = options({ missing: 'skip' });
    expect(await checkSnapshot(skipping, 'a.png', white, {})).toMatchObject({
      status: 'new',
      images: { actual: 'images/a.actual.png' },
    });
    expect(await Bun.file(join(skipping.dir, 'a.png')).exists()).toBe(false);
  });

  test('a change fails with baseline, actual and diff in the report', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const r = await checkSnapshot(o, 'a.png', dotted, {});
    expect(r).toMatchObject({ status: 'changed', diffPixels: 1, diffRatio: 1 / 16 });
    expect(r.message).toBe('1 px differ (6.25%)');
    for (const kind of ['baseline', 'actual', 'diff'])
      expect(await Bun.file(join(o.reportDir, `images/a.${kind}.png`)).exists()).toBe(true);
  });

  test('tolerances let small changes pass', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    expect((await checkSnapshot(o, 'a.png', dotted, { maxDiffPixels: 1 })).status).toBe('passed');
    expect((await checkSnapshot(o, 'a.png', dotted, { maxDiffPixelRatio: 0.1 })).status).toBe(
      'passed',
    );
  });

  test('a size change always fails', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const taller = encodePng(solid(4, 5, [255, 255, 255, 255]));
    const r = await checkSnapshot(o, 'a.png', taller, { maxDiffPixelRatio: 1 });
    expect(r.status).toBe('changed');
    expect(r.message).toContain('size');
  });

  test('update rewrites changed baselines only', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const update = { ...o, update: true };
    expect((await checkSnapshot(update, 'a.png', white, {})).status).toBe('passed');
    expect((await checkSnapshot(update, 'a.png', dotted, {})).status).toBe('updated');
    expect((await checkSnapshot(o, 'a.png', dotted, {})).status).toBe('passed');
    expect((await checkSnapshot({ ...update, missing: 'fail' }, 'b.png', white, {})).status).toBe(
      'new',
    );
  });
});

describe('report', () => {
  const result = (status: VisualResult['status'], label: string): VisualResult => ({
    id: 'x',
    label,
    viewport: { width: 1024, height: 768 },
    file: 'x.png',
    status,
    message: status === 'changed' ? '3 px differ | <b>' : undefined,
    images: status === 'changed' ? { baseline: 'images/x.baseline.png' } : {},
  });
  const results = [
    result('passed', 'A › Ok'),
    result('changed', 'B › <Changed>'),
    result('new', 'C › New'),
  ];

  test('counts and failure status', () => {
    expect(countByStatus(results)).toMatchObject({ passed: 1, changed: 1, new: 1, missing: 0 });
    expect(results.map((r) => isVisualFailure(r))).toEqual([false, true, false]);
  });

  test('HTML lists what needs a look, escaped, failures first', async () => {
    const dir = join(work, 'report');
    const path = await writeReport(dir, results);
    const html = await Bun.file(path).text();
    expect(html).toContain('B › &lt;Changed&gt;');
    expect(html).toContain('3 px differ | &lt;b&gt;');
    expect(html).toContain('src="images/x.baseline.png"');
    expect(html).not.toContain('A › Ok');
    expect(html.indexOf('Changed')).toBeLessThan(html.indexOf('C › New'));
    const json: unknown = await Bun.file(join(dir, 'report.json')).json();
    expect(json).toMatchObject({ counts: { changed: 1 } });
    expect(await Bun.file(await writeReport(join(work, 'empty'), [])).text()).toContain(
      'No visual changes.',
    );
  });

  test('job summary in Markdown', () => {
    const md = summaryMarkdown(results, 'Visual (react)');
    expect(md).toContain('### Visual (react)');
    expect(md).toContain('passed 1 · new 1 · changed 1');
    expect(md).toContain(String.raw`| changed | B › &lt;Changed> | x.png | 3 px differ \| &lt;b> |`);
    expect(md).not.toContain('A › Ok');
    expect(summaryMarkdown([])).toContain('No stories.');
    expect(summaryMarkdown([result('passed', 'A')])).toContain('No visual changes.');
  });
});
