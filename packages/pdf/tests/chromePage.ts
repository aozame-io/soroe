/** The sample app in a real Chrome, for the tests that need its layout: how to open a page and to ask it things. */
import { afterAll, beforeAll } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { sampleApp, type FRAMEWORKS, type SampleApp } from './sampleApp';

type ChromePage = {
  readonly app: SampleApp;
  readonly view: Bun.WebView;
  /** What the page says about itself, once `ready` is true there. */
  seen: <T>(ready: string, value: string) => Promise<T>;
  /** Opens the page of a framework, with a file and settings in the query. */
  open: (framework: (typeof FRAMEWORKS)[number], query: string) => Promise<void>;
};

/** Call once in a test file: the app is built before its tests, with these files. */
export function chromePage(files: Readonly<Record<string, Uint8Array<ArrayBuffer>>>): ChromePage {
  warmChrome();
  let app: SampleApp | undefined;
  let view: Bun.WebView | undefined;
  beforeAll(async () => {
    app = await sampleApp(files);
    const path = process.env['BUN_CHROME_PATH'];
    const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
    view = new Bun.WebView({
      backend:
        path === undefined || path === ''
          ? { type: 'chrome', url: false, argv }
          : { type: 'chrome', url: false, path, argv },
      width: 900,
      height: 700,
    });
  }, 180_000);
  afterAll(async () => {
    view?.close();
    await app?.stop();
  });
  const page: ChromePage = {
    get app() {
      if (app === undefined) throw new Error('outside a test');
      return app;
    },
    get view() {
      if (view === undefined) throw new Error('outside a test');
      return view;
    },
    async seen<T>(ready: string, value: string): Promise<T> {
      // oxlint-disable-next-line no-restricted-syntax -- asks again until the page has got there
      for (let tries = 0; tries < 200; tries += 1) {
        // oxlint-disable-next-line no-await-in-loop -- as above
        if (await page.view.evaluate<boolean>(`Boolean(${ready})`))
          return page.view.evaluate<T>(value);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await Bun.sleep(50);
      }
      const text = await page.view.evaluate<string>('document.body.innerText');
      throw new Error(`never true in the page: ${ready}\n${text}`);
    },
    open: (framework, query) => page.view.navigate(`${page.app.url}${framework}.html?${query}`),
  };
  return page;
}

/** A page is painted when its canvas and the text over it are there. */
export const PAINTED = (page: number): string =>
  `document.querySelector('[data-page="${page}"] canvas') && document.querySelector('[data-page="${page}"] span')`;
export const TEXT = (page: number): string =>
  `[...document.querySelectorAll('[data-page="${page}"] span')].map((span) => span.textContent).join('|')`;
