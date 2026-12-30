/** The logo of the sidebar (`brandImage`) in the browser's tab, while the project has no icon of its own. */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import { LOGO_ICON } from '../../../src/shared/options/logo';
import { showDotInTab, showLogoInTab } from '../../../src/ui/manager/sidebar/tabIcon';
import { setupDom } from '../../support/dom';

setupDom('');

const SIZES: Record<string, [width: number, height: number]> = {
  '/square.svg': [64, 64],
  '/wide.svg': [240, 60],
  '/unknown.svg': [0, 0],
};

/** Images that load at once: happy-dom loads none. */
class LoadedImage {
  #loaded = (): void => {};
  naturalWidth = 0;
  naturalHeight = 0;
  addEventListener(_type: string, loaded: () => void): void {
    this.#loaded = loaded;
  }
  set src(url: string) {
    [this.naturalWidth, this.naturalHeight] = SIZES[url] ?? [0, 0];
    this.#loaded();
  }
}

const usual = globalThis.Image;
const icon = (): string | null | undefined =>
  document.head.querySelector('link[rel~="icon"]')?.getAttribute('href');

function pageWith(...hrefs: string[]): void {
  document.head.replaceChildren(
    ...hrefs.map((href) => Object.assign(document.createElement('link'), { rel: 'icon', href })),
  );
}

beforeEach(() => {
  Object.assign(globalThis, { Image: LoadedImage });
  pageWith(LOGO_ICON);
});
afterEach(() => {
  showLogoInTab(undefined);
  Object.assign(globalThis, { Image: usual });
});

test("a logo about as wide as high takes the place of Soroe's mark", () => {
  showLogoInTab('/square.svg');
  expect(icon()).toBe('/square.svg');
  // The tests' dot is drawn for Soroe's mark only
  showDotInTab('#123456');
  expect(icon()).toBe('/square.svg');
  showLogoInTab(undefined);
  expect(icon()).toBe(LOGO_ICON);
});

test('a wide logo, or one of unknown size, is not squeezed into the tab', () => {
  showLogoInTab('/square.svg');
  showLogoInTab('/wide.svg');
  expect(icon()).toBe(LOGO_ICON);
  showLogoInTab('/unknown.svg');
  expect(icon()).toBe(LOGO_ICON);
});

test("the project's own icon stays", () => {
  pageWith('/mine.svg');
  showLogoInTab('/square.svg');
  showDotInTab('#123456');
  expect(icon()).toBe('/mine.svg');
  pageWith(LOGO_ICON, '/mine.svg');
  showDotInTab('#123456');
  expect(icon()).toBe(LOGO_ICON);
});
