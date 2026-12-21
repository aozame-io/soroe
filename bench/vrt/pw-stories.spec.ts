// Every story of the Storybook index, screenshotted after the story (and its play function) finished.
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

type Entry = { id: string; type: string };
const index = JSON.parse(readFileSync(`${process.env.SB_DIR}/index.json`, 'utf8')) as {
  entries: Record<string, Entry>;
};
const stories = Object.values(index.entries).filter((e) => e.type === 'story');

test.describe.configure({ mode: 'parallel' });
for (const { id } of stories) {
  test(id, async ({ page }) => {
    await page.addInitScript(() => {
      let ch: { emit: (type: string, ...args: unknown[]) => unknown } | undefined;
      const w = window as unknown as Record<string, unknown>;
      Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
        configurable: true,
        get: () => ch,
        set(v: { emit: (type: string, ...args: unknown[]) => unknown }) {
          ch = v;
          const emit = v.emit.bind(v);
          v.emit = (type, ...args) => {
            if (type === 'storyRendered') w.__done = true;
            return emit(type, ...args);
          };
        },
      });
    });
    await page.goto(`/iframe.html?id=${id}&viewMode=story`);
    await page.waitForFunction(
      () => (window as unknown as Record<string, unknown>).__done === true,
    );
    await expect(page).toHaveScreenshot(`${id}.png`);
  });
}
