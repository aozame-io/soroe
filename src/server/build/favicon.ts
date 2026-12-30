/**
 * The icon of the catalog's tab. It is part of the page from the first byte: Safari looks for icons
 * once, and a script that changes them later may come too late.
 */
// oxlint-disable node/no-sync -- at most two lookups per static folder each time the page is written, which is not async
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { LOGO_ICON } from '../../shared/options/logo';
import type { ResolvedConfig } from '../config/resolvedConfig';

/** In the order Storybook looks for them. */
const FILES = ['favicon.svg', 'favicon.ico'];

/** The icon in the first of the folders served at the root that has one, as in Storybook. */
function servedIcon(dirs: ResolvedConfig['staticDirs']): string | undefined {
  const [file] = dirs
    .filter(({ to }) => to === '/')
    .flatMap(({ from }) => FILES.filter((name) => existsSync(join(from, name))));
  // Relative: a build may be published in a folder of its site
  return file === undefined ? undefined : `./${file}`;
}

function hasIcon(head: string): boolean {
  let found = false;
  new HTMLRewriter()
    .on('link', {
      element(link) {
        const names = link.getAttribute('rel')?.toLowerCase().split(/\s+/u) ?? [];
        if (names.includes('icon')) found = true;
      },
    })
    .transform(head);
  return found;
}

/**
 * The tag of the tab's icon: `favicon`, a file of `staticDirs`, or Soroe's own mark. Empty when
 * `managerHead` has an icon: with a second one in the page, each browser would choose for itself.
 */
export function iconTag(
  config: Pick<ResolvedConfig, 'favicon' | 'managerHead' | 'staticDirs'>,
): string {
  if (hasIcon(config.managerHead)) return '';
  const href = config.favicon ?? servedIcon(config.staticDirs) ?? LOGO_ICON;
  // Only what would end the attribute: an SVG in a `data:` address is full of `'`
  return `<link rel="icon" href="${href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">`;
}
