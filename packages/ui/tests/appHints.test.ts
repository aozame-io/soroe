/** The hints of an installable web app (install, new version, offline), compiled for each framework, in a real Chrome. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
beforeAll(async () => {
  pages = await openPages();
});
afterAll(() => pages.close());

describe.each(FRAMEWORKS)('%s', (framework) => {
  const run = async <T>(script: string): Promise<T> => {
    const value = await pages.view.evaluate<T>(script);
    await pages.read('#app-says'); // what it changed is drawn
    return value;
  };
  const press = (name: string) =>
    run(`[...document.querySelectorAll('#hints button')]
      .find((el) => el.checkVisibility() && (el.ariaLabel ?? el.textContent) === ${JSON.stringify(name)}).click()`);
  const text = (selector: string) =>
    run<string>(`document.querySelector(${JSON.stringify(selector)}).textContent`);

  test('the button opens the steps, and "not now" takes the hint away', async () => {
    await pages.load(framework);
    await press('Show how');
    const steps = await run<{ open: boolean; lines: string[]; sign: number }>(`(() => {
      const dialog = document.querySelector('#install-steps');
      const box = dialog.querySelector('li svg').getBoundingClientRect();
      return { open: dialog.open, lines: [...dialog.querySelectorAll('ol > li')].map((li) => li.textContent), sign: Math.round(box.width) };
    })()`);
    expect(steps.open).toBe(true);
    expect(steps.lines).toHaveLength(3);
    expect(steps.lines[1]).toContain('Add to Home Screen');
    expect(steps.sign).toBeGreaterThan(12);
    await run(`document.querySelector('#install-steps button').click()`);
    expect(await run<boolean>(`document.querySelector('#install-steps').open`)).toBe(false);
    await press('Close');
    expect(await run<boolean>(`document.querySelector('#install-steps') === null`)).toBe(true);
  });

  test('offline and a new version show in areas that were there before', async () => {
    await pages.load(framework);
    const areas = `[...document.querySelectorAll('#hints [role="status"]')]`;
    await run(`void (globalThis.before = ${areas})`);
    expect(await run<string>(`${areas}.map((el) => el.textContent).join('')`)).toBe('');
    await press('Connection');
    expect(await text('#hints [role="status"]')).toContain('You are offline.');
    await press('Connection');
    expect(await text('#hints [role="status"]')).toBe('');
    await press('Arrive');
    await press('Reload');
    expect(await run<boolean[]>(`${areas}.map((el, i) => el === globalThis.before[i])`)).toEqual([
      true,
      true,
    ]);
    expect(
      await run<number>(
        `document.querySelectorAll('#hints [aria-busy="true"], #hints [aria-disabled="true"]').length`,
      ),
    ).toBeGreaterThan(0);
  });
});
