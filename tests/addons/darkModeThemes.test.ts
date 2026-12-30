/** The themes given to the dark mode addon, on pages that show no story: in the whole manager. */
import { beforeAll, expect, test } from 'bun:test';

import { deliver, flush, setupDom } from '../support/dom';
import { $, type Boot, bootManager, entry, managerConfigScript } from '../support/managerBoot';

setupDom(managerConfigScript());

const brand = (): string | undefined => $('#app header a').title;
const ready = { type: 'previewReady', globalTypes: {}, initialGlobals: {} } as const;

let boot: Boot;
beforeAll(async () => {
  localStorage.clear();
  await import('../../src/ui/addons/darkMode/manager');
  boot = await bootManager({
    url: '/?path=/settings/theme',
    entries: [entry('Welcome', 'Docs', { type: 'docs' })],
  });
});

test('a page has the themes of the project before anything is drawn behind it', async () => {
  const darkMode = { light: { brandTitle: 'Acme' }, dark: { brandTitle: 'Acme at night' } };
  deliver({ ...ready, parameters: { darkMode } }, boot.preview.win);
  await flush();
  expect(brand()).toBe('Acme');
});

test('a pair of themes in the config wins over them, in the mode of the addon', async () => {
  const { addons } = await import('../../src/manager');
  const { create } = await import('../../src/theming');
  const { dispatchEvent } = await import('../../src/ui/manager/registry');
  const light = create({ base: 'light', brandTitle: 'Pair' });
  const dark = create({ base: 'dark', brandTitle: 'Pair at night' });
  addons.setConfig({ theme: { light, dark } });
  expect(brand()).toBe('Pair');
  dispatchEvent('UPDATE_DARK_MODE', ['dark']);
  expect(brand()).toBe('Pair at night');
  const darkMode = { dark: { brandTitle: 'Late' } };
  deliver({ ...ready, parameters: { darkMode } }, boot.preview.win);
  await flush();
  expect(brand()).toBe('Pair at night');
});
