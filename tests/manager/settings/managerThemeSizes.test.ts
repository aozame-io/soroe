/** Sizes of a theme and a pair of themes (`addons.setConfig({ theme })`) in the catalog UI. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';
import { type Boot, bootManager, entry, managerConfigScript, $ } from '../../support/managerBoot';

setupDom(managerConfigScript());

let booted: Boot;

const UI_THEME = 'Theme of the catalog UI';
const group = (): HTMLElement => $(`[role="radiogroup"][aria-label="${UI_THEME}"]`);
const options = (): string[] => [...group().querySelectorAll('label')].map((el) => el.textContent);

async function pick(option: string): Promise<void> {
  const found = [...group().querySelectorAll('label')].find((el) => el.textContent === option);
  found?.querySelector('input')?.click();
  await flush();
}

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/settings/theme',
    entries: [entry('Button', 'Primary')],
  });
});

describe('theme of the catalog UI', () => {
  const mode = (): string | undefined => document.documentElement.dataset['soroeTheme'];
  const style = (): string => document.documentElement.getAttribute('style') ?? '';
  const told = (): unknown =>
    booted.preview.posted.findLast((m) => (m as { type?: string }).type === 'setColorMode');

  test('sizes of the theme reach the UI, and stay in the mode the theme was not made for', async () => {
    const { addons } = await import('../../../src/ui/manager/storybookApi');
    const { create } = await import('../../../src/theming');
    addons.setConfig({
      theme: create({
        base: 'light',
        appBg: '#fedcba',
        fontSize: 16,
        spacing: 5,
        smallBorderRadius: 9,
      }),
    });
    await flush();
    ['--soroe-text-m: 16px', '--soroe-space-m: 10px', '--soroe-radius-s: 9px'].forEach((part) => {
      expect(style()).toContain(part);
    });
    expect(style()).toContain('--soroe-control-m: 32px');

    await pick('Dark');
    expect(mode()).toBe('dark');
    expect(style()).not.toContain('#fedcba');
    ['--soroe-text-m: 16px', '--soroe-space-m: 10px', '--soroe-radius-s: 9px'].forEach((part) => {
      expect(style()).toContain(part);
    });

    addons.setConfig({ theme: create({ base: 'light', brandTitle: 'Acme UI' }) });
    await flush();
    expect(style()).not.toContain('--soroe-text-m:');
    await pick('Automatic (Light)');
  });

  test('of a pair of themes, the mode picks one, and docs pages are told which', async () => {
    const { addons } = await import('../../../src/ui/manager/storybookApi');
    const { create } = await import('../../../src/theming');
    const light = create({ base: 'light', appBg: '#fedcba' });
    const dark = create({ base: 'dark', appBg: '#012345' });
    addons.setConfig({ theme: { light, dark } });
    await flush();
    // No choice: as the OS is
    expect(options()[0]).toBe('Automatic (Light)');
    expect([mode(), style().includes('#fedcba')]).toEqual(['light', true]);
    expect(told()).toEqual({
      soroe: true,
      type: 'setColorMode',
      mode: 'light',
      shade: 'off-white',
      theme: light,
    });

    await pick('Dark');
    expect([mode(), style().includes('#012345'), style().includes('#fedcba')]).toEqual([
      'dark',
      true,
      false,
    ]);
    expect(told()).toEqual({
      soroe: true,
      type: 'setColorMode',
      mode: 'dark',
      shade: 'off-white',
      theme: dark,
    });

    // A pair with nothing of its own is not passed on: the project's own page shows
    addons.setConfig({
      theme: { light: create({ base: 'light' }), dark: create({ base: 'dark' }) },
    });
    await flush();
    expect(told()).toEqual({ soroe: true, type: 'setColorMode', mode: 'dark', shade: 'off-white' });
    // One theme is for the UI alone, as in Storybook
    addons.setConfig({ theme: dark });
    await flush();
    expect(told()).toEqual({ soroe: true, type: 'setColorMode', mode: 'dark', shade: 'off-white' });
    addons.setConfig({ theme: create({ base: 'light', brandTitle: 'Acme UI' }) });
    await pick('Automatic (Light)');
    expect(told()).toEqual({
      soroe: true,
      type: 'setColorMode',
      mode: 'light',
      shade: 'off-white',
    });
  });
});
