/**
 * `@soroe/soroe/playwright`: opens a story in a Playwright test and waits until it is ready.
 *
 *   import { gotoStory } from '@soroe/soroe/playwright';
 *
 *   test('saves on click', async ({ page }) => {
 *     const story = await gotoStory(page, 'Components/Button/Primary');
 *     await story.getByRole('button').click();
 *   });
 *
 * Playwright runs in Node, so the code is plain JavaScript (bin/playwright.js) and only the types are
 * here. They name just what is used of Playwright's `Page`: Soroe does not depend on Playwright, and
 * any package that brings it (`@playwright/test`, `playwright`, `playwright-core`) works.
 */

type Answer = { ok: () => boolean; status: () => number };

/** What `gotoStory` uses of Playwright's `Page`. `Root` is its `Locator`. */
export type StoryPage<Root> = {
  goto: (url: string, options: { waitUntil: 'commit'; timeout: number }) => Promise<Answer | null>;
  waitForFunction: (
    expression: string,
    arg: undefined,
    options: { timeout: number },
  ) => Promise<{ jsonValue: () => Promise<unknown> }>;
  locator: (selector: string) => Root;
  on: (event: 'pageerror', listener: (error: Error) => void) => unknown;
  off: (event: 'pageerror', listener: (error: Error) => void) => unknown;
  request: {
    get: (
      url: string,
      options: { timeout: number },
    ) => Promise<Answer & { json: () => Promise<unknown> }>;
  };
};

export type GotoStoryOptions = {
  /** Args over the story's own. Only values that fit in the catalog's URL (no functions, no markup). */
  args?: Record<string, unknown> | undefined;
  /** Globals, such as a theme or a locale: `{ theme: 'dark' }`. */
  globals?: Record<string, unknown> | undefined;
  /** Address of the catalog. Default: `baseURL` of the Playwright config. */
  url?: string | undefined;
  /** How long to wait for the story and its play function, in milliseconds. Default: 15000. */
  timeout?: number | undefined;
};

/**
 * Opens a story on its own, without the catalog around it, and waits until it is rendered and its
 * play function is done. Throws when one of them fails. `story` is the name as in the sidebar
 * (`Components/Button/Primary`) or the id from the URL (`components-button--primary`).
 *
 * Returns the element the story is rendered in. What a story puts elsewhere on the page, such as a
 * dialog, is found through `page`.
 */
export declare function gotoStory<Root>(
  page: StoryPage<Root>,
  story: string,
  options?: GotoStoryOptions,
): Promise<Root>;
