/** Typing a new shortcut on the settings page, and going back to the defaults. */
import { beforeAll, expect, test } from 'bun:test';

import type { API } from '../src/client/manager/storybookApi';
import { flush, setupDom } from './dom';
import { $, $$, bootManager, entry, key, managerConfigScript } from './managerBoot';

setupDom(managerConfigScript());

let api: API;
const input = (label: string): HTMLInputElement =>
  $(`.soroe-shortcut-input[aria-label="${label}"]`) as HTMLInputElement;

beforeAll(async () => {
  ({ api } = await bootManager({
    url: '/?path=/settings/shortcuts',
    entries: [entry('Button', 'One')],
  }));
});

test('Ctrl counts as ⌘, typing does not reach the shortcuts, and Restore works again', async () => {
  const before = input('Toggle toolbar').value;
  let reached = 0;
  const count = (): void => {
    reached += 1;
  };
  document.addEventListener('keydown', count);
  const rebind = async (): Promise<void> => {
    input('Toggle toolbar').dispatchEvent(new Event('focus'));
    await flush();
    key('j', { code: 'KeyJ', ctrlKey: true }, input('Toggle toolbar'));
    input('Toggle toolbar').dispatchEvent(new Event('blur'));
    await flush();
    expect(api.getShortcutKeys()['toolbar'] as unknown).toEqual(['meta', 'J']);
    $('#restoreDefaultsHotkeys').click();
    await flush();
    expect(input('Toggle toolbar').value).toBe(before);
    expect($$('.soroe-shortcut-mark').map((m) => m.textContent)).not.toContain('✓');
  };
  await rebind();
  await rebind();
  document.removeEventListener('keydown', count);
  expect(reached).toBe(0);
});
