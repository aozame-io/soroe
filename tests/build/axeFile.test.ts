/** In the dev server and in builds axe-core is a file of its own, which a page reads for its first check only. */
import { expect, spyOn, test } from 'bun:test';
import { join } from 'node:path';

import axeFilePlugin from '../../src/server/build/axeFilePlugin';
import { setupDom } from '../support/dom';

setupDom();

const RUN = join(import.meta.dir, '../../packages/addon-a11y/src/run.ts');

/** The scripts and other files of a bundle without splitting, which is what the dev server makes. */
async function bundle(plugins: Bun.BunPlugin[]): Promise<{ script: string; assets: number }> {
  const { outputs } = await Bun.build({ entrypoints: [RUN], target: 'browser', plugins });
  const [entry] = outputs;
  return { script: (await entry?.text()) ?? '', assets: outputs.length - 1 };
}

test('the plugin takes axe-core out of the script', async () => {
  const [plain, dev] = await Promise.all([bundle([]), bundle([axeFilePlugin])]);
  expect(plain.script.length).toBeGreaterThan(1_000_000);
  expect(plain.assets).toBe(0);
  expect(dev.script.length).toBeLessThan(20_000);
  expect(dev.assets).toBe(1);
});

test('the file is asked for once, and again after it failed', async () => {
  const { loadAxe } = await import('../../packages/addon-a11y/src/axeFile');
  // happy-dom loads no scripts, so the test says how each one ended
  const asked: HTMLScriptElement[] = [];
  const append = spyOn(document.head, 'append').mockImplementation((...nodes) => {
    asked.push(...nodes.filter((node) => node instanceof HTMLScriptElement));
  });

  const failed = loadAxe();
  asked[0]?.dispatchEvent(new Event('error'));
  await expect(failed).rejects.toThrow('could not be loaded');

  const both = Promise.all([loadAxe(), loadAxe()]);
  expect(asked).toHaveLength(2);
  const axe = { run: () => undefined };
  Reflect.set(globalThis, 'axe', axe);
  asked[1]?.dispatchEvent(new Event('load'));
  expect<unknown[]>(await both).toEqual([axe, axe]);

  Reflect.deleteProperty(globalThis, 'axe');
  await expect(loadAxe()).rejects.toThrow('did not start');
  append.mockRestore();
});
