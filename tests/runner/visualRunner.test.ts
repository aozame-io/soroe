/**
 * `soroe test --visual` against a real headless Chrome (Bun.WebView), like `mise run test:stories`.
 * Chrome comes from BUN_CHROME_PATH or Bun's auto-detection.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests, type TestOptions } from '../../src/server/runner/runner';
import type { VisualResult } from '../../src/server/visual/visual';
import { withTimeout } from '../../src/shared/timeout';
import { warmChrome } from '../support/chrome';

warmChrome();

let dir: string;
const out: string[] = [];

const story = (colour: string): string => `
export default { title: 'Shots' };
export const Plain = { render: () => '<button style="background:${colour};color:#fff;padding:8px">Go</button>' };
export const Phones = {
  render: () => '<p>wide <span class="clock">12:34:56</span></p>',
  parameters: { visual: { viewports: [320, { width: 640, height: 480 }], mask: ['.clock', '::bad('], delay: 5 } },
};
export const Off = { render: () => '<p>off</p>', parameters: { visual: false } };
export const Tagged = { tags: ['!visual'], render: () => '<p>tagged</p>' };
export const Broken = {
  render: () => {
    throw new Error('render broke');
  },
};
export const Full = { render: () => '<div style="height:40px;background:#123">full</div>', parameters: { layout: 'fullscreen' } };
// an element with no size: nothing to frame, so the root's own box is captured
export const Empty = { render: () => '<span></span>' };
`;

const options = (extra: TestOptions['screenshots'] = {}): TestOptions => ({
  cwd: dir,
  renderer: 'vanilla',
  timeout: 5000,
  screenshots: {
    dir: join(dir, 'shots'),
    reportDir: join(dir, 'report'),
    missing: 'write',
    ...extra,
  },
});

const statuses = (results: VisualResult[] | undefined): Record<string, string> =>
  Object.fromEntries((results ?? []).map((r) => [r.file, r.status]));

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-visual-run-'));
  await Bun.write(join(dir, 'src/Shots.stories.js'), story('#1f5fd6'));
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('soroe test --visual', () => {
  test('first run writes a baseline per story and viewport', async () => {
    const summary = await runTests(options());
    expect(statuses(summary.visual?.results)).toEqual({
      'shots--plain.png': 'new',
      'shots--phones@320x768.png': 'new',
      'shots--phones@640x480.png': 'new',
      'shots--full.png': 'new',
      'shots--empty.png': 'new',
    });
    // `Broken` failed to render, so it has no screenshot; `Off` and `Tagged` opted out
    expect(summary.failed).toBe(1);
    const files = await readdir(join(dir, 'shots'));
    expect(files.toSorted()).toEqual([
      'shots--empty.png',
      'shots--full.png',
      'shots--phones@320x768.png',
      'shots--phones@640x480.png',
      'shots--plain.png',
    ]);
    // the story's own box plus a margin, not the whole 1024×768 viewport
    const plain = await Bun.file(join(dir, 'shots/shots--plain.png')).bytes();
    const width = new DataView(plain.buffer).getUint32(16);
    expect(width).toBeLessThan(200);
    // fullscreen keeps the whole width
    const full = await Bun.file(join(dir, 'shots/shots--full.png')).bytes();
    expect(new DataView(full.buffer).getUint32(16)).toBe(1024);
    expect(out.join('\n')).toContain('visual new');
    expect(summary.visual?.report).toBe(join(dir, 'report/index.html'));
  });

  test('the same stories pass again, pixel for pixel', async () => {
    const summary = await runTests(options());
    expect(new Set(Object.values(statuses(summary.visual?.results)))).toEqual(new Set(['passed']));
  });

  test('a change fails the story, fills the report and the job summary', async () => {
    await Bun.write(join(dir, 'src/Shots.stories.js'), story('#a3182f'));
    const summaryFile = join(dir, 'step-summary.md');
    const previous = process.env['GITHUB_STEP_SUMMARY'];
    process.env['GITHUB_STEP_SUMMARY'] = summaryFile;
    try {
      const summary = await runTests(options());
      const plain = summary.results.find((r) => r.id === 'shots--plain');
      expect(plain?.status).toBe('failed');
      expect(plain?.error).toBe('visual: 1 of 1 screenshots failed');
      expect(statuses(summary.visual?.results)['shots--plain.png']).toBe('changed');
      expect(await readdir(join(dir, 'report/images'))).toContain('shots--plain.diff.png');
      expect(await Bun.file(summaryFile).text()).toContain('| changed | Shots › Plain |');
      expect(out.join('\n')).toContain('visual changed');
    } finally {
      if (previous === undefined) delete process.env['GITHUB_STEP_SUMMARY'];
      else process.env['GITHUB_STEP_SUMMARY'] = previous;
    }
  });

  test('a tolerance lets the change through (reported as within tolerance)', async () => {
    await Bun.write(
      join(dir, 'soroe.config.js'),
      'export default { visual: { maxDiffPixelRatio: 1 } };',
    );
    try {
      const summary = await runTests(options());
      expect(statuses(summary.visual?.results)['shots--plain.png']).toBe('passed');
      expect(out.join('\n')).toContain('within tolerance');
    } finally {
      await rm(join(dir, 'soroe.config.js'));
    }
  });

  test('--update rewrites the changed baseline, then it passes', async () => {
    const updated = await runTests(options({ update: true }));
    expect(statuses(updated.visual?.results)['shots--plain.png']).toBe('updated');
    const again = await runTests(options());
    expect(statuses(again.visual?.results)['shots--plain.png']).toBe('passed');
  });

  test('missing baselines fail with --missing fail, defaults come from the config', async () => {
    const summary = await runTests({
      cwd: dir,
      renderer: 'vanilla',
      filter: 'plain',
      screenshots: { missing: 'fail' },
    });
    expect(statuses(summary.visual?.results)).toEqual({ 'shots--plain.png': 'missing' });
    // config defaults: <root>/__visual__/<platform> and <root>/catalog-visual-report
    expect(summary.visual?.report).toBe(join(dir, 'catalog-visual-report/index.html'));
  });

  test('waits for a story that says it is loading, and not for one that always is', async () => {
    const loading = (ms: number, size: number) => `export default { title: 'Load' };
const box = (text, size, busy) => '<p aria-busy="' + busy + '" style="margin:0;height:' + size + 'px">' + text + '</p>';
export const Data = {
  render: () => {
    const el = document.createElement('div');
    el.innerHTML = box('Loading', 20, true);
    setTimeout(() => { el.innerHTML = box('Data', ${String(size)}, false); }, ${String(ms)});
    return el;
  },
};
export const Always = { render: () => box('Loading', 20, true) };
export const Hidden = { render: () => '<p>shown</p><p aria-busy="true" hidden>never seen</p>' };`;
    const height = async (file: string): Promise<number> => {
      const png = await Bun.file(join(dir, 'loading', file)).bytes();
      return new DataView(png.buffer).getUint32(20);
    };
    const file = join(dir, 'src/Shots.stories.js');
    const run = () => runTests(options({ dir: join(dir, 'loading') }));
    await Bun.write(file, loading(300, 90));
    await run();
    // The data is in the image, its size too, and not the loading text before it
    expect(await height('load--data.png')).toBe(90);
    expect(await height('load--always.png')).toBe(20);
    const again = await run();
    expect(again).toMatchObject({ passed: 3, failed: 0 });
    // Still found when it is the data that changes
    await Bun.write(file, loading(300, 91));
    const changed = await run();
    expect(statuses(changed.visual?.results)).toEqual({
      'load--data.png': 'changed',
      'load--always.png': 'passed',
      'load--hidden.png': 'passed',
    });
  });

  test('a screenshot that takes too long is an error, not a hang', async () => {
    await Bun.write(
      join(dir, 'src/Shots.stories.js'),
      `export default { title: 'Slow' };
export const Late = { render: () => '<p>late</p>', parameters: { visual: { delay: 2000 } } };`,
    );
    const summary = await runTests({ ...options(), timeout: 500 });
    const late = summary.visual?.results[0];
    expect(late?.status).toBe('error');
    expect(late?.message).toContain('timed out after 500 ms');
    expect(summary.failed).toBe(1);
  });
});

test('withTimeout passes results through and clears its timer', async () => {
  expect(await withTimeout(Promise.resolve(42), 50, 'quick')).toBe(42);
  await expect(withTimeout(Bun.sleep(100), 10, 'slow')).rejects.toThrow(
    'slow timed out after 10 ms',
  );
});
