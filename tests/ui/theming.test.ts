import { afterAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../../src/build/static';
import { loadConfig } from '../../src/config/config';
import { create, themes, themeToCssVars, toTheme } from '../../src/theming';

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
