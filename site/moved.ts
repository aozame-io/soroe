/**
 * サイトから無くなったアドレスに置く、いまのアドレスへ送るだけの HTML。
 *
 * - Soroe UI のガイド（前の /ui/）: Soroe UI は Najimu という別のリポジトリになり、ガイドもそちらのサイトにある。同じ名前のページへ送る
 * - 出さなくなったプレリリースのチャンネル（/alpha/ など）: 直下にある同じページへ送る
 *
 * GitHub Pages は、無いページにはどのチャンネルでも直下の 404.html（一番新しい正式版のもの）を出すので、
 * main の 404 の画面で送っても効かない。
 */
import { exists } from 'node:fs/promises';
import { join } from 'node:path';

import { LOCALES } from './locales';
import { NAJIMU, SITE } from './meta';

const GUIDES = [
  '',
  'accessibility',
  'artifacts',
  'charts',
  'code',
  'forms',
  'icons',
  'install',
  'installable',
  'languages',
  'maps',
  'markdown',
  'markdown-editor',
  'model',
  'office',
  'pdf',
  'phones',
  'rich-text-editor',
  'street-map',
  'theming',
];
const COMPONENTS = [
  '',
  'assistant',
  'buttons',
  'calculator',
  'camera',
  'cards',
  'chat',
  'choosing',
  'code-runner',
  'codes',
  'colors',
  'comments',
  'cropping',
  'dashboards',
  'data',
  'dates',
  'devices',
  'dice',
  'drag-and-drop',
  'drawing',
  'emoji',
  'feedback',
  'files',
  'fonts',
  'frames',
  'guides',
  'icon-picker',
  'keyboard',
  'layout',
  'links',
  'location',
  'media',
  'messaging',
  'music',
  'navigation',
  'overlays',
  'page-tools',
  'picture-button',
  'playback',
  'recorder',
  'text-fields',
  'time',
  'toolbars',
  'viewers',
  'voice',
];
const SCREENS = ['', 'emails', 'settings', 'sign-in'];

/** 引っ越したページの名前。もう増えない */
const MOVED = [
  ...GUIDES,
  ...COMPONENTS.map((name) => `components/${name}`),
  ...SCREENS.map((name) => `screens/${name}`),
];

const fileOf = (page: string): string =>
  page === '' || page.endsWith('/') ? `${page}index.html` : `${page}.html`;

/** チャンネルの中の前のファイル → いまのアドレス */
export function movedPages(): Map<string, string> {
  const languages = ['', ...Object.keys(LOCALES).map((code) => `${code}/`)];
  return new Map([
    ...languages.flatMap((language) =>
      MOVED.map((page) => [`${language}ui/${fileOf(page)}`, NAJIMU + language + page] as const),
    ),
    // カタログは Najimu のサイトに無いので、ガイドの入口へ送る
    ['demo/ui/index.html', NAJIMU] as const,
  ]);
}

/** `#…` と `?…` も付けたまま送る。JavaScript が無ければページの頭へ */
const forwardPage = (to: string): string => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page has moved</title>
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="${to}" />
    <script>
      location.replace(${JSON.stringify(to)} + location.search + location.hash);
    </script>
    <meta http-equiv="refresh" content="1; url=${to}" />
  </head>
  <body>
    <a href="${to}">This page has moved</a>
  </body>
</html>
`;

/**
 * 前のアドレスから送るページを、Soroe UI のガイドがもう無いチャンネルに置く。`out` は全チャンネルを置いたフォルダ、
 * `paths` はチャンネルのパス（直下は ''）。置いたチャンネルを返す
 */
export async function forwardMoved(out: string, paths: readonly string[]): Promise<string[]> {
  const checked = await Promise.all(
    paths.map(async (path) => ((await exists(join(out, path, 'ui/index.html'))) ? [] : [path])),
  );
  const without = checked.flat();
  await Promise.all(
    without.flatMap((path) =>
      [...movedPages()].map(([file, to]) => Bun.write(join(out, path, file), forwardPage(to))),
    ),
  );
  return without;
}

/**
 * 出さなくなったチャンネル（`retired`。site/channels.ts の retiredChannels）に、直下にある同じページへ送るページを置く。
 * `paths` は出しているチャンネルのパス。直下のフォルダの中にあるので、そのページは写さない
 */
export async function forwardRetired(
  out: string,
  retired: readonly string[],
  paths: readonly string[],
): Promise<void> {
  if (retired.length === 0) return;
  const others = [...paths, ...retired].filter((path) => path !== '');
  const files = await Array.fromAsync(new Bun.Glob('**/*.html').scan({ cwd: out }));
  const pages = files.filter(
    (file) => file !== '404.html' && !others.some((path) => file.startsWith(path)),
  );
  await Promise.all(
    retired.flatMap((path) =>
      pages.map((file) =>
        Bun.write(
          join(out, path, file),
          forwardPage(SITE + file.replace(/(?:(?<![^/])index)?\.html$/u, '')),
        ),
      ),
    ),
  );
}
