/** What axe does not see, on every story of the JSX components in high contrast: the focus. */
import { describe, expect, test } from 'bun:test';

import { catalogPage, PARTS } from './catalogPage';
import { tabThrough } from './tabKey';

const page = catalogPage();

describe.each(PARTS)('every story, part %d', (part) => {
  test('in high contrast: axe, and a focus line of 2px on all that Tab reaches', async () => {
    await page.media({ 'forced-colors': 'active' });
    expect(await page.onEach(part, 'Light', () => tabThrough(page.view()))).toEqual([]);
    await page.media({});
  }, 60_000);
});
