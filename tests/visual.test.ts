import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../src/config';
import { encodePng } from '../src/png';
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
import { solid } from './helpers';

const work = await mkdtemp(join(tmpdir(), 'wc-visual-'));
const white = await encodePng(solid(4, 4, [255, 255, 255, 255]));
const dotted = await encodePng(solid(4, 4, [255, 255, 255, 255], { '0,0': [0, 0, 0, 255] }));
afterAll(() => rm(work, { recursive: true, force: true }));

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
    expect(snapshotFile('button--primary', { width: 1024, height: 768 })).toBe(
      'button--primary.png',
    );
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

  test('tolerances let small changes pass', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    expect(await status(o, 'a.png', dotted, { maxDiffPixels: 1 })).toBe('passed');
    expect(await status(o, 'a.png', dotted, { maxDiffPixelRatio: 0.1 })).toBe('passed');
  });

  test('a size change always fails', async () => {
    const o = options();
    await checkSnapshot(o, 'a.png', white, {});
    const taller = await encodePng(solid(4, 5, [255, 255, 255, 255]));
    const r = await checkSnapshot(o, 'a.png', taller, { maxDiffPixelRatio: 1 });
    expect(r.status).toBe('changed');
    expect(r.message).toContain('size');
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
    const emptyReport = await writeReport(join(work, 'empty'), []);
    expect(await Bun.file(emptyReport).text()).toContain('No visual changes.');
  });

  test('job summary in Markdown', () => {
    const md = summaryMarkdown(results, 'Visual (react)');
    expect(md).toContain('### Visual (react)');
    expect(md).toContain('passed 1 · new 1 · changed 1');
    expect(md).toContain(
      String.raw`| changed | B › &lt;Changed> | x.png | 3 px differ \| &lt;b> |`,
    );
    expect(md).not.toContain('A › Ok');
    expect(summaryMarkdown([])).toContain('No stories.');
    expect(summaryMarkdown([result('passed', 'A')])).toContain('No visual changes.');
  });
});
