/** `parameters.visual` / `parameters.chromatic` / config `visual`: reading, merging, naming. */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { loadConfig } from '../../src/server/config/config';
import { toViewport, toVisualSettings } from '../../src/server/visual/visualModel';
import { mergeVisualSettings, modeSlug } from '../../src/server/visual/visualSettings';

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
    expect(toVisualSettings({ delay: -1, viewports: [], mask: [1] })).toEqual({ mask: [] });
    expect(toVisualSettings(false)).toEqual({ disable: true });
    expect(toVisualSettings('nope')).toEqual({});
  });

  test('later layers win, missing keys are inherited', () => {
    expect(
      mergeVisualSettings({ threshold: 0.2, delay: 10 }, { delay: 0 }, { mask: ['a'] }),
    ).toEqual({ threshold: 0.2, delay: 0, mask: ['a'] });
  });

  test("Chromatic's names and the newer keys", () => {
    expect(
      toVisualSettings({
        disableSnapshot: true,
        diffThreshold: 0.063,
        diffIncludeAntiAliasing: true,
        ignoreSelectors: ['.ad'],
        cropToViewport: true,
        prefersReducedMotion: 'reduce',
        forcedColors: 'active',
        media: 'print',
        modes: { dark: { theme: 'dark' }, broken: 'x', 'Small phone': { viewport: 'mobile1' } },
      }),
    ).toEqual({
      disable: true,
      threshold: 0.063,
      diffIncludeAntiAliasing: true,
      ignoreSelectors: ['.ad'],
      cropToViewport: true,
      prefersReducedMotion: 'reduce',
      forcedColors: 'active',
      media: 'print',
      modes: { dark: { theme: 'dark' }, 'Small phone': { viewport: 'mobile1' } },
    });
    // our own names win over Chromatic's in the same object; bad values are dropped
    expect(
      toVisualSettings({
        disable: false,
        disableSnapshot: true,
        threshold: 0.2,
        diffThreshold: 0.5,
        media: 'tv',
        forcedColors: true,
        prefersReducedMotion: 'fast',
        cropToViewport: 'yes',
        modes: { off: 1 },
      }),
    ).toEqual({ disable: false, threshold: 0.2 });
  });

  test('modes merge by name, so a story can turn one off', () => {
    const merged = mergeVisualSettings(
      { modes: { light: { theme: 'light' }, dark: { theme: 'dark' } } },
      { delay: 5 },
      { modes: { dark: { disable: true }, rtl: { dir: 'rtl' } } },
    );
    expect(merged).toEqual({
      delay: 5,
      modes: { light: { theme: 'light' }, dark: { disable: true }, rtl: { dir: 'rtl' } },
    });
  });

  test('viewports: width, object or WxH; mode names become file names', () => {
    expect(toViewport(320)).toEqual({ width: 320, height: 768 });
    expect(toViewport('375x667')).toEqual({ width: 375, height: 667 });
    // it may be the name of one of the project's own sizes
    expect(toViewport('375')).toBeUndefined();
    expect(toViewport(' 375 x 667')).toBeUndefined();
    expect(toViewport('mobile1')).toBeUndefined();
    expect(toViewport({ width: 10.6, height: 0.2 })).toEqual({ width: 11, height: 1 });
    expect(modeSlug('Dark Mobile (RTL)')).toBe('dark-mobile-rtl');
    // Names in other scripts keep their letters: as `mode`, two such modes shared one baseline
    expect(modeSlug('ライト')).toBe('ライト');
    expect(modeSlug('ダーク (小)')).toBe('ダーク-小');
    expect(modeSlug('Été 2')).toBe('été-2');
    expect(modeSlug('!?')).toBe('mode');
  });

  test('config: defaults, folders relative to the root', async () => {
    const root = join(import.meta.dir, '../../examples/react');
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
