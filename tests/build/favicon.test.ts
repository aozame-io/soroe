/** The tab's icon is in the page from the start, and there is only one: `favicon`, a static file, or Soroe's. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { managerHtml } from '../../src/server/build/managerHtml';
import { loadConfig } from '../../src/server/config/config';
import type { UserConfig } from '../../src/shared/options/define';
import { LOGO_ICON } from '../../src/shared/options/logo';

let dir: string;
let plain: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-favicon-'));
  plain = join(dir, 'plain');
  await Bun.write(join(plain, 'package.json'), '{}');
  await Bun.write(join(dir, 'public/favicon.ico'), 'ico');
  await Bun.write(join(dir, 'brand/favicon.svg'), '<svg/>');
  await Bun.write(join(dir, 'brand/favicon.ico'), 'ico');
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** The addresses of the icons in the page, as the browser reads them. */
async function icons(options: Partial<UserConfig>, root = dir): Promise<(string | null)[]> {
  const config = await loadConfig(root, { renderer: 'vanilla', ...options });
  const found: (string | null)[] = [];
  new HTMLRewriter()
    .on('link[rel~="icon"]', {
      element(link) {
        found.push(link.getAttribute('href'));
      },
    })
    .transform(managerHtml(config, false, { js: 'm.js', css: 'm.css', files: new Map() }));
  return found;
}

test("a project without an icon has Soroe's", async () => {
  expect(await icons({}, plain)).toEqual([LOGO_ICON]);
});

test('favicon.svg or favicon.ico of a folder served at the root is used, as in Storybook', async () => {
  expect(await icons({})).toEqual(['./favicon.ico']);
  // `.svg` before `.ico`, and the folder listed first before the others
  expect(await icons({ staticDirs: ['brand', 'public'] })).toEqual(['./favicon.svg']);
  expect(await icons({ staticDirs: ['public', 'brand'] })).toEqual(['./favicon.ico']);
  expect(await icons({ staticDirs: [{ from: 'brand', to: '/brand' }] })).toEqual([LOGO_ICON]);
});

test('`favicon` comes before the files, and cannot leave its attribute', async () => {
  expect(await icons({ favicon: './brand/mark.svg' })).toEqual(['./brand/mark.svg']);
  const config = await loadConfig(dir, { renderer: 'vanilla', favicon: 'data:,"><i>' });
  const html = managerHtml(config, false, { js: 'm.js', css: 'm.css', files: new Map() });
  expect(html).not.toContain('data:,"');
});

test('an icon in `managerHead` is the only one', async () => {
  const link = '<link href="/mine.png" rel="shortcut icon">';
  expect(await icons({ favicon: './x.svg', managerHead: link })).toEqual(['/mine.png']);
  // Those of iPhones and pinned tabs are not the tab's
  const others = '<link rel="apple-touch-icon" href="/a.png"><link rel="mask-icon" href="/m.svg">';
  expect(await icons({ managerHead: others })).toEqual(['./favicon.ico']);
});
