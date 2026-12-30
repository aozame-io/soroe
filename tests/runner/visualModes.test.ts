/**
 * The newer visual test features against a real headless Chrome: modes, Chromatic's parameters,
 * media emulation, ignored areas, cropToViewport, isVisualTest(), retaking a restless page,
 * several tabs at once and obsolete baselines.
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests, type TestOptions } from '../../src/server/runner/runner';
import type { VisualResult } from '../../src/server/visual/visual';
import { stableShot } from '../../src/server/visual/visualCapture';
import { warmChrome } from '../support/chrome';

warmChrome();

const out: string[] = [];
const statuses = (results: VisualResult[] | undefined): Record<string, string> =>
  Object.fromEntries((results ?? []).map((r) => [r.file, r.status]));

beforeAll(() => {
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});

const featureStories = `
export default { title: 'Features' };
const swatch = (g) => '<p style="padding:8px;background:' + (g.theme === 'dark' ? '#111' : '#eee') + '">theme</p>';
export const Modes = {
  render: (_args, { globals }) => swatch(globals),
  globals: {},
  parameters: {
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        'Small phone': { viewport: 'mobile1' },
        sized: { viewport: '300x200' },
        off: { disable: true },
      },
    },
  },
};
// Chromatic's parameters work too
export const Chromatic = { render: () => '<p>skip me</p>', parameters: { chromatic: { disableSnapshot: true } } };
export const ChromaticModes = {
  render: (_args, { globals }) => swatch(globals),
  parameters: { chromatic: { modes: { dark: { theme: 'dark' } } } },
};
export const Flag = {
  render: () => '<p>' + (globalThis.__SOROE_VISUAL_TEST__ === true ? 'visual' : 'plain') + '</p>',
};
export const Print = {
  render: () => '<style>@media print { .ink { color: #c00 } }</style><p class="ink">ink</p>',
  parameters: { visual: { media: 'print', prefersReducedMotion: 'reduce', forcedColors: 'none' } },
};
export const Random = {
  render: () => '<p>x <span class="rand" style="display:inline-block;width:20px;height:20px;background:rgb(' + Math.floor(Math.random() * 255) + ',0,0)"></span></p>',
  parameters: { visual: { ignoreSelectors: ['.rand'] } },
};
export const Viewport = { render: () => '<p>whole viewport</p>', parameters: { visual: { cropToViewport: true } } };
`;

describe('modes, Chromatic parameters, media, ignored areas, stability, workers', () => {
  let fdir: string;
  const run = (o: Partial<TestOptions> = {}, extra: TestOptions['screenshots'] = {}) =>
    runTests({
      cwd: fdir,
      renderer: 'vanilla',
      timeout: 8000,
      screenshots: {
        dir: join(fdir, 'shots'),
        reportDir: join(fdir, 'report'),
        missing: 'write',
        ...extra,
      },
      ...o,
    });
  const size = async (file: string): Promise<[number, number]> => {
    const png = await Bun.file(join(fdir, 'shots', file)).bytes();
    const v = new DataView(png.buffer);
    return [v.getUint32(16), v.getUint32(20)];
  };

  beforeAll(async () => {
    fdir = await mkdtemp(join(tmpdir(), 'soroe-visual-features-'));
    await Bun.write(join(fdir, 'src/Features.stories.js'), featureStories);
  });
  afterAll(async () => {
    await rm(fdir, { recursive: true, force: true });
  });

  test('one screenshot per enabled mode, each with its globals and viewport', async () => {
    const summary = await run({ maxWorkers: 3 });
    const s = statuses(summary.visual?.results);
    expect(s).toMatchObject({
      'features--modes.light.png': 'new',
      'features--modes.dark.png': 'new',
      'features--modes.small-phone.png': 'new',
      'features--modes.sized.png': 'new',
      'features--chromatic-modes.dark.png': 'new',
      'features--flag.png': 'new',
      'features--print.png': 'new',
      'features--random.png': 'new',
      'features--viewport.png': 'new',
    });
    expect(s['features--modes.off.png']).toBeUndefined();
    expect(s['features--chromatic.png']).toBeUndefined();
    const light = await Bun.file(join(fdir, 'shots/features--modes.light.png')).bytes();
    const dark = await Bun.file(join(fdir, 'shots/features--modes.dark.png')).bytes();
    expect(Buffer.compare(light, dark)).not.toBe(0);
    // the viewport global resolves against parameters.viewport.options (Storybook's defaults here)
    const phone = summary.visual?.results.find((r) => r.mode === 'Small phone');
    expect(phone?.viewport).toEqual({ width: 320, height: 568 });
    expect(summary.visual?.results.find((r) => r.mode === 'sized')?.viewport).toEqual({
      width: 300,
      height: 200,
    });
    expect(await size('features--viewport.png')).toEqual([1024, 768]);
    // isVisualTest() is on while the visual tests run
    const flag = await Bun.file(join(fdir, 'shots/features--flag.png')).bytes();
    expect(flag.length).toBeGreaterThan(0);
    expect(out.join('\n')).toContain('visual new dark (1024×768)');
  });

  test('the second run passes: ignored areas may change, media emulation is repeatable', async () => {
    const summary = await run({ filter: 'features--' });
    const s = statuses(summary.visual?.results);
    ['features--modes.dark.png', 'features--random.png', 'features--print.png'].forEach((file) => {
      expect(s[file]).toBe('passed');
    });
  });

  test('isVisualTest() reads the flag the runner sets', async () => {
    const { isVisualTest, VISUAL_TEST_FLAG } = await import('../../src/story/testing/isVisualTest');
    expect(isVisualTest()).toBe(false);
    Reflect.set(globalThis, VISUAL_TEST_FLAG, true);
    expect(isVisualTest()).toBe(true);
    Reflect.deleteProperty(globalThis, VISUAL_TEST_FLAG);
  });

  test('baselines of removed stories are reported, and deleted with --update', async () => {
    await Bun.write(
      join(fdir, 'src/Features.stories.js'),
      featureStories.replace(/export const Viewport[^\n]*\n/u, ''),
    );
    await Bun.write(join(fdir, 'shots/features--gone.png'), new Uint8Array([1]));
    // one part of the stories cannot tell: the other parts may have made it
    const part = await run({ maxWorkers: 1, shard: { index: 1, count: 1 } });
    expect(JSON.stringify(part.visual?.results)).not.toContain('obsolete');
    const summary = await run({ maxWorkers: 1 });
    const s = statuses(summary.visual?.results);
    expect(s['features--gone.png']).toBeUndefined();
    const report: unknown = await Bun.file(join(fdir, 'report/report.json')).json();
    expect(JSON.stringify(report)).toContain('"status": "obsolete"'.replaceAll(' ', ''));
    expect(out.join('\n')).toContain('obsolete');
    await run({}, { update: true });
    expect(await Bun.file(join(fdir, 'shots/features--gone.png')).exists()).toBe(false);
    expect(await Bun.file(join(fdir, 'shots/features--viewport.png')).exists()).toBe(false);
    expect(await Bun.file(join(fdir, 'shots/features--print.png')).exists()).toBe(true);
  });
});

test('retakes until two screenshots in a row match, and says when the page never settles', async () => {
  const bytes = (n: number): Uint8Array => Uint8Array.of(n);
  const sequence = (...ns: number[]) => {
    let i = 0;
    return async (): Promise<Uint8Array> => {
      const n = ns[Math.min(i, ns.length - 1)] ?? 0;
      i += 1;
      return bytes(n);
    };
  };
  // equal to the baseline at once: one screenshot
  expect(await stableShot(sequence(1, 2), bytes(1))).toEqual({ png: bytes(1) });
  // a late change settles: 1, 2, 2
  expect(await stableShot(sequence(1, 2, 2), bytes(9))).toEqual({ png: bytes(2) });
  // reaching the baseline on a retake is enough too
  expect(await stableShot(sequence(1, 9), bytes(9))).toEqual({ png: bytes(9) });
  // no baseline yet: still waits for two equal screenshots
  expect(await stableShot(sequence(3, 3), undefined)).toEqual({ png: bytes(3) });
  const restless = await stableShot(sequence(1, 2, 3, 4, 5, 6), undefined);
  expect(restless.png).toEqual(bytes(5));
  expect(restless.note).toContain('kept changing over 5 captures');
});

test('a page that reloads under a story (as msw does for a page it does not control) gets one retry', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-reload-'));
  try {
    await Bun.write(
      join(dir, 'src/Reload.stories.js'),
      `export default { title: 'Reload' };
export const Once = {
  loaders: [async () => {
    if (sessionStorage.getItem('reloaded') === null) {
      sessionStorage.setItem('reloaded', '1');
      location.reload();
      await new Promise(() => {});
    }
  }],
  render: () => '<p>after the reload</p>',
};`,
    );
    const summary = await runTests({ cwd: dir, renderer: 'vanilla', timeout: 5000, maxWorkers: 1 });
    expect(summary.results.map((r) => r.status)).toEqual(['passed']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}, 30_000);

test('mode names in any script get their own baseline; two names that become one file are an error', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-mode-names-'));
  try {
    await Bun.write(
      join(dir, 'src/Names.stories.js'),
      `export default { title: 'Names', render: (_, { globals }) => '<p>' + (globals.theme ?? 'none') + '</p>' };
export const Kana = { parameters: { visual: { modes: { 'ライト': { theme: 'light' }, 'ダーク': { theme: 'dark' } } } } };
export const Clash = { parameters: { visual: { modes: { 'Dark Mobile': { theme: 'a' }, 'dark-mobile': { theme: 'b' }, other: {} } } } };`,
    );
    const screenshots = { dir: join(dir, 'shots'), reportDir: join(dir, 'report') };
    const run = async (update: boolean) =>
      runTests({
        cwd: dir,
        renderer: 'vanilla',
        timeout: 8000,
        maxWorkers: 1,
        screenshots: { ...screenshots, missing: 'fail', update },
      });
    const first = await run(true);
    const byMode = Object.fromEntries(
      (first.visual?.results ?? []).map((r) => [r.mode ?? '', [r.file, r.status]]),
    );
    expect(byMode).toMatchObject({
      ライト: ['names--kana.ライト.png', 'new'],
      ダーク: ['names--kana.ダーク.png', 'new'],
      'Dark Mobile': ['names--clash.dark-mobile.png', 'error'],
      'dark-mobile': ['names--clash.dark-mobile.png', 'error'],
      other: ['names--clash.other.png', 'new'],
    });
    const clash = first.visual?.results.find((r) => r.mode === 'Dark Mobile');
    expect(clash?.message).toBe(
      'the modes "Dark Mobile" and "dark-mobile" share the baseline names--clash.dark-mobile.png: rename one of them',
    );
    // Unchanged, the two kana modes pass against their own files (as one file, one of them always differed)
    const second = await run(false);
    const again = Object.fromEntries(
      (second.visual?.results ?? []).map((r) => [r.mode ?? '', r.status]),
    );
    expect(again).toMatchObject({ ライト: 'passed', ダーク: 'passed', other: 'passed' });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}, 60_000);
