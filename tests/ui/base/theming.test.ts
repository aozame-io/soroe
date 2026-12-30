import { afterAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../../../src/server/build/static';
import { loadConfig } from '../../../src/server/config/config';
import {
  create,
  inMode,
  isPlain,
  themes,
  themeSizeVars,
  themeToCssVars,
  toTheme,
  toThemePair,
} from '../../../src/theming';
import { inShade } from '../../../src/ui/common/lightShade';
import { tokensOf, touchTokens } from '../readTokens';

const tmp = join(tmpdir(), `soroe-theming-${process.pid}`);
afterAll(() => rm(tmp, { recursive: true, force: true }));

describe('theming', () => {
  test('create fills the rest from the base theme', () => {
    const t = create({ base: 'dark', colorSecondary: '#3fb950', brandTitle: 'Acme' });
    expect(t.appBg).toBe(themes.dark.appBg);
    expect(t.colorSecondary).toBe('#3fb950');
    expect(t.brandTitle).toBe('Acme');
    expect(create({ base: 'light' }, { appBg: '#000' }).appBg).toBe('#000');
  });

  test('normal follows the OS (light when there is no matchMedia)', () => {
    expect(themes.normal).toBe(themes.light);
  });

  test('toTheme keeps known keys of the right type and needs a base', () => {
    expect(toTheme({ appBg: '#000' })).toBeUndefined();
    expect(toTheme('dark')).toBeUndefined();
    const t = toTheme({ base: 'light', appBg: '#111', unknown: 'x', textColor: 42, brandUrl: '/' });
    expect(t?.appBg).toBe('#111');
    expect(t?.textColor).toBe(themes.light.textColor);
    expect(t?.brandUrl).toBe('/');
    expect(t !== undefined && 'unknown' in t).toBe(false);
  });

  test('maps to the manager CSS variables', () => {
    const vars = themeToCssVars(create({ base: 'light', appBorderRadius: 10, barBg: '#eee' }));
    expect(vars['--soroe-radius-m']).toBe('10px');
    expect(vars['--soroe-bar-bg']).toBe('#eee');
    expect(vars['--soroe-accent']).toBe(themes.light.colorSecondary);
  });

  test('the panel has the background of the theme, and the gray only where the theme names none', () => {
    const panel = (vars: Parameters<typeof create>[0]): string | undefined =>
      themeToCssVars(create(vars))['--soroe-panel-bg'];
    expect(panel({ base: 'light', colorSecondary: '#3fb950' })).toBe(themes.light.appBg);
    expect(panel({ base: 'light', appContentBg: '#fffbe6' })).toBe('#fffbe6');
    // White written out, as Storybook themes do, beside a background of their own
    expect(panel({ base: 'light', appBg: '#f3f6fa', appContentBg: '#ffffff' })).toBe('#ffffff');
    expect(panel({ base: 'dark' })).toBe(themes.dark.appContentBg);
  });
});

describe('the ground behind stories, and white', () => {
  const vars = (theme: ReturnType<typeof create>) => themeToCssVars(inShade(theme, 'white'));

  test('is gray with an accent of your own, white with grounds of your own, and yours when given', () => {
    const accent = create({ base: 'light', colorSecondary: '#0a7' });
    expect(accent.appPreviewBg).toBe(themes.light.appPreviewBg);
    expect(create({ base: 'light', appBg: '#fee' }).appPreviewBg).toBe('#ffffff');
    expect(create({ base: 'dark', appContentBg: '#012' }).appPreviewBg).toBe('#ffffff');
    expect(create({ base: 'light', appBg: '#fee', appPreviewBg: '#eef' }).appPreviewBg).toBe(
      '#eef',
    );
  });

  test('white changes the base colors and leaves yours', () => {
    const own = vars(create({ base: 'light', colorSecondary: '#0a7', appPreviewBg: '#eef' }));
    expect(own['--soroe-bg']).toBe('#f6f7f9');
    expect(own['--soroe-panel-bg']).toBe('#ffffff');
    expect(own['--soroe-accent']).toBe('#0a7');
    expect(own['--soroe-preview-bg']).toBe('#eef');
    const dark = vars(themes.dark);
    expect(dark['--soroe-preview-bg']).toBe('#ffffff');
    expect(dark['--soroe-bg']).toBe(themes.dark.appBg);
    expect(inShade(themes.light, 'off-white')).toBe(themes.light);
  });
});

describe('sizes of a theme', () => {
  test('a theme that sets none leaves every size to the stylesheet', () => {
    expect(themeSizeVars(themes.light)).toEqual({});
    expect(themeSizeVars(create({ base: 'dark', appBg: '#000' }))).toEqual({});
  });

  test('the defaults written out are the sizes of the stylesheet', () => {
    const inCss = tokensOf('light');
    const vars = themeSizeVars(
      create({
        base: 'light',
        fontSize: 16,
        spacing: 4,
        controlHeight: 32,
        smallBorderRadius: 4,
        pillBorderRadius: 999,
      }),
    );
    expect(Object.keys(vars)).toHaveLength(19);
    Object.entries(vars).forEach(([name, value]) => {
      expect(`${name}: ${value}`).toBe(`${name}: ${inCss.get(name) ?? 'not in the stylesheet'}`);
    });
  });

  test('text keeps its ratios, and controls grow with it', () => {
    const vars = themeSizeVars(create({ base: 'light', fontSize: 18 }));
    expect(vars['--soroe-text-s']).toBe('16px');
    expect(vars['--soroe-text-m']).toBe('18px');
    expect(vars['--soroe-text-l']).toBe('20px');
    expect(vars['--soroe-control-m']).toBe('36px');
    expect(vars['--soroe-space-m']).toBeUndefined();
  });

  test('a control height of its own wins, and gaps are multiples of the step', () => {
    const vars = themeSizeVars(
      create({ base: 'light', fontSize: 16, controlHeight: 40, spacing: 5 }),
    );
    expect(vars['--soroe-control-s']).toBe('36px');
    expect(vars['--soroe-control-m']).toBe('40px');
    expect(vars['--soroe-control-xl']).toBe('52px');
    expect(vars['--soroe-space-2xs']).toBe('2.5px');
    expect(vars['--soroe-space-xl']).toBe('20px');
  });

  test('where the finger is the pointer, controls keep their extra height', () => {
    const touch = touchTokens();
    const vars = themeSizeVars(create({ base: 'light', controlHeight: 32 }), true);
    Object.entries(vars).forEach(([name, value]) => {
      expect([name, touch.get(name)]).toEqual([name, value]);
    });
  });

  test('corners: square small ones and square pills', () => {
    const vars = themeSizeVars(create({ base: 'dark', smallBorderRadius: 0, pillBorderRadius: 0 }));
    expect(vars).toEqual({ '--soroe-radius-s': '0px', '--soroe-radius-full': '0px' });
  });

  test('icons: the style, the corners and the line of a theme, and nothing for a theme without them', () => {
    expect(themeSizeVars(create({ base: 'light' }))).toEqual({});
    expect(themeSizeVars(create({ base: 'light', iconStyle: 'solid' }))).toEqual({
      '--soroe-icon-solid': '1',
      '--soroe-icon-tone': '0',
    });
    expect(
      themeSizeVars(
        create({ base: 'dark', iconStyle: 'duotone', iconCorners: 'sharp', iconStroke: 1.6 }),
      ),
    ).toEqual({
      '--soroe-icon-solid': '0',
      '--soroe-icon-tone': '0.2',
      '--soroe-icon-cap': 'square',
      '--soroe-icon-join': 'miter',
      '--soroe-icon-stroke': '1.6',
    });
    expect(
      themeSizeVars(create({ base: 'light', iconStyle: 'line', iconCorners: 'round' })),
    ).toEqual({
      '--soroe-icon-solid': '0',
      '--soroe-icon-tone': '0',
      '--soroe-icon-cap': 'round',
      '--soroe-icon-join': 'round',
    });
  });

  test('toTheme keeps the words it knows for the icons, and drops others', () => {
    const t = toTheme({
      base: 'light',
      iconStyle: 'solid',
      iconCorners: 'pointy',
      iconStroke: '2',
    });
    expect([t?.iconStyle, t?.iconCorners, t?.iconStroke]).toEqual(['solid', undefined, undefined]);
    expect(toTheme({ base: 'dark', iconStyle: 'filled', iconStroke: 1.8 })).toMatchObject({
      iconStroke: 1.8,
    });
    expect(toTheme({ base: 'dark', iconStyle: 'filled' })?.iconStyle).toBeUndefined();
  });

  test('toTheme keeps sizes that are numbers, and drops negative ones', () => {
    const t = toTheme({ base: 'light', fontSize: 16, spacing: '5', controlHeight: -1 });
    expect([t?.fontSize, t?.spacing, t?.controlHeight]).toEqual([16, undefined, undefined]);
  });
});

describe('a theme in the other mode', () => {
  const acme = create({
    base: 'light',
    appBg: '#fedcba',
    brandTitle: 'Acme',
    fontBase: 'Georgia',
    fontCode: 'Courier',
    appBorderRadius: 12,
    fontSize: 16,
    smallBorderRadius: 8,
  });

  test('gets the colors of that mode and keeps brand, fonts, radii and sizes', () => {
    const dark = inMode(acme, 'dark');
    expect(dark).toEqual({
      ...themes.dark,
      brandTitle: 'Acme',
      fontBase: 'Georgia',
      fontCode: 'Courier',
      appBorderRadius: 12,
      fontSize: 16,
      smallBorderRadius: 8,
    });
    expect(inMode(acme, 'light')).toBe(acme);
  });

  test('a pair needs both themes, and each is of its place', () => {
    expect(toThemePair(acme)).toBeUndefined();
    expect(toThemePair({ light: acme })).toBeUndefined();
    expect(toThemePair({ light: acme, dark: 'dark' })).toBeUndefined();
    const pair = toThemePair({ light: acme, dark: { ...acme, appBg: '#012345' } });
    expect(pair?.light).toEqual(acme);
    expect([pair?.dark.base, pair?.dark.appBg]).toEqual(['dark', '#012345']);
  });

  test('plain: nothing of the UI differs from the base theme', () => {
    expect(isPlain(themes.light)).toBe(true);
    expect(isPlain(create({ base: 'dark', brandTitle: 'Acme' }))).toBe(true);
    expect(isPlain(create({ base: 'dark', appBg: '#000' }))).toBe(false);
    expect(isPlain(create({ base: 'light', fontBase: 'Georgia' }))).toBe(false);
    expect(isPlain(create({ base: 'light', fontSize: 16 }))).toBe(false);
  });
});

describe('manager file', () => {
  test('.soroe/manager.ts is found and bundled into the manager', async () => {
    const root = join(tmp, 'project');
    await Bun.write(
      join(root, 'src/A.stories.ts'),
      "export default { title: 'A' };\nexport const One = { render: () => 'x' };\n",
    );
    await Bun.write(
      join(root, '.soroe/manager.ts'),
      "globalThis.__wcManagerMarker = 'manager-file-ran';\n",
    );
    const config = await loadConfig(root);
    expect(config.manager).toBe(join(root, '.soroe/manager.ts'));
    const outDir = join(tmp, 'out');
    await buildStatic({ cwd: root, outDir, quiet: true, renderer: 'vanilla' });
    const page = await Bun.file(join(outDir, 'index.html')).text();
    const src = /src="\.\/(assets\/manager-\w+\.js)"/u.exec(page)?.[1] ?? 'missing';
    const manager = await Bun.file(join(outDir, src)).text();
    expect(manager).toContain('manager-file-ran');
    // the built-in measure addon is bundled too
    expect(manager).toContain('measureEnabled');
  });
});
