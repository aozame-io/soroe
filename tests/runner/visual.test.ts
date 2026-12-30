import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { encodePng } from '../../src/server/visual/png';
import {
  checkSnapshot,
  defaultMissing,
  obsoleteBaselines,
  platformDir,
  sameBytes,
  snapshotFile,
  type SnapshotOptions,
} from '../../src/server/visual/visual';
import { solid } from '../support/helpers';

const work = await mkdtemp(join(tmpdir(), 'soroe-visual-'));
const white = await encodePng(solid(4, 4, [255, 255, 255, 255]));
const dotted = await encodePng(solid(4, 4, [255, 255, 255, 255], { '0,0': [0, 0, 0, 255] }));
afterAll(() => rm(work, { recursive: true, force: true }));

describe('snapshots', () => {
  test('file names and folders', () => {
    expect(snapshotFile('button--primary', { width: 1024, height: 768 })).toBe(
      'button--primary.png',
    );
    expect(snapshotFile('button--primary', { width: 375, height: 667 })).toBe(
      'button--primary@375x667.png',
    );
    expect(platformDir('/x', 'darwin')).toBe(join('/x', 'darwin'));
    // a mode names the file; its viewport is part of the mode
    expect(snapshotFile('button--primary', { width: 375, height: 667 }, 'Dark mobile')).toBe(
      'button--primary.dark-mobile.png',
    );
  });

  test('byte comparison', () => {
    expect(sameBytes(white, Uint8Array.from(white))).toBe(true);
    expect(sameBytes(white, dotted)).toBe(false);
    expect(sameBytes(white, white.subarray(1))).toBe(false);
  });

  test('missing baselines fail only on CI by default', () => {
    expect(defaultMissing({})).toBe('write');
    expect(defaultMissing({ CI: 'true' })).toBe('fail');
    expect(defaultMissing({ CI: 'false' })).toBe('write');
    expect(defaultMissing({ CI: '0' })).toBe('write');
  });

  const status = async (...args: Parameters<typeof checkSnapshot>): Promise<string> => {
    const r = await checkSnapshot(...args);
    return r.status;
  };
  const exists = async (path: string): Promise<boolean> => Bun.file(path).exists();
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
    expect(await status(o, 'a.png', white, {})).toBe('new');
    expect(await exists(join(o.dir, 'a.png'))).toBe(true);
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
    expect(await exists(join(failing.reportDir, 'images/a.actual.png'))).toBe(true);
    expect(await exists(join(failing.dir, 'a.png'))).toBe(false);

    const skipping = options({ missing: 'skip' });
    expect(await checkSnapshot(skipping, 'a.png', white, {})).toMatchObject({
      status: 'new',
      images: { actual: 'images/a.actual.png' },
    });
    expect(await exists(join(skipping.dir, 'a.png'))).toBe(false);
  });

  test('a change fails with baseline, actual and diff in the report', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const r = await checkSnapshot(o, 'a.png', dotted, {});
    expect(r).toMatchObject({ status: 'changed', diffPixels: 1, diffRatio: 1 / 16 });
    expect(r.message).toBe('1 px differ (6.25%)');
    const written = await Promise.all(
      ['baseline', 'actual', 'diff'].map(async (kind) =>
        exists(join(o.reportDir, `images/a.${kind}.png`)),
      ),
    );
    expect(written).toEqual([true, true, true]);
  });

  test('--update replaces a baseline that no longer reads; without it the error stays', async () => {
    const o = options();
    const broken = new TextEncoder().encode('<<<<<<< HEAD');
    await Bun.write(join(o.dir, 'a.png'), broken);
    await expect(checkSnapshot(o, 'a.png', white, {})).rejects.toThrow('bad signature');
    expect(await Bun.file(join(o.dir, 'a.png')).bytes()).toEqual(broken);
    expect(await status({ ...o, update: true }, 'a.png', white, {})).toBe('updated');
    expect([...(await Bun.file(join(o.dir, 'a.png')).bytes())]).toEqual([...white]);
  });

  test('tolerances let small changes pass', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    expect(await status(o, 'a.png', dotted, { maxDiffPixels: 1 })).toBe('passed');
    expect(await status(o, 'a.png', dotted, { maxDiffPixelRatio: 0.1 })).toBe('passed');
  });

  test('a faint change of a whole area fails, unless a threshold or a tolerance allows it', async () => {
    const o = options();
    const before = await encodePng(solid(20, 20, [0x5b, 0x5b, 0xd6, 255]));
    const after = await encodePng(solid(20, 20, [0x6b, 0x5b, 0xd6, 255]));
    await checkSnapshot(o, 'a.png', before, {});
    const r = await checkSnapshot(o, 'a.png', after, {});
    expect(r).toMatchObject({ status: 'changed', diffPixels: 324 });
    expect(r.area).toEqual({ x: 1, y: 1, width: 18, height: 18 });
    expect(r.message).toBe('324 px differ (81.00%): a faint color change');
    expect(await status(o, 'a.png', after, { threshold: 0.1 })).toBe('passed');
    expect(await status(o, 'a.png', after, { maxDiffPixels: 324 })).toBe('passed');
    expect(await status(o, 'a.png', after, { maxDiffPixels: 323 })).toBe('changed');
  });

  test('a size change always fails', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const taller = await encodePng(solid(4, 5, [255, 255, 255, 255]));
    const r = await checkSnapshot(o, 'a.png', taller, { maxDiffPixelRatio: 1 });
    expect(r.status).toBe('changed');
    expect(r.message).toContain('(baseline 4×4, screenshot 4×5)');
  });

  test('ignored areas and the anti-aliasing switch reach the comparison; notes end the message', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const ignore = [{ x: 0, y: 0, width: 1, height: 1 }];
    expect(await status(o, 'a.png', dotted, {}, { ignore })).toBe('passed');
    const r = await checkSnapshot(o, 'a.png', dotted, {}, { note: 'it kept moving' });
    expect(r.message).toBe('1 px differ (6.25%); it kept moving');
    // a baseline handed in by the caller is used instead of the file (null = none yet)
    expect(await status(o, 'a.png', dotted, {}, { baseline: dotted })).toBe('passed');
    const fresh = options({ missing: 'skip' });
    expect(await status(fresh, 'b.png', dotted, {}, { baseline: null })).toBe('new');
  });

  test('baselines no story produced are obsolete; --update deletes them', async () => {
    const o = options();
    expect(await obsoleteBaselines(o, [])).toEqual([]);
    await checkSnapshot(o, 'kept.png', white, {});
    await checkSnapshot(o, 'old.png', white, {});
    await Bun.write(join(o.dir, 'notes.txt'), 'not a baseline');
    expect(await obsoleteBaselines(o, ['kept.png'])).toEqual(['old.png']);
    expect(await exists(join(o.dir, 'old.png'))).toBe(true);
    expect(await obsoleteBaselines({ ...o, update: true }, ['kept.png'])).toEqual(['old.png']);
    expect(await exists(join(o.dir, 'old.png'))).toBe(false);
    expect(await exists(join(o.dir, 'kept.png'))).toBe(true);
  });

  test('update rewrites changed baselines only', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const update = { ...o, update: true };
    expect(await status(update, 'a.png', white, {})).toBe('passed');
    expect(await status(update, 'a.png', dotted, {})).toBe('updated');
    expect(await status(o, 'a.png', dotted, {})).toBe('passed');
    expect(await status({ ...update, missing: 'fail' }, 'b.png', white, {})).toBe('new');
  });
});
