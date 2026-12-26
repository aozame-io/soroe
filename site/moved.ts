/**
 * Soroe UI のガイド（前の /ui/）の引っ越し先。Soroe UI は Najimu という別のリポジトリになり、ガイドもそちらのサイトにある。
 * 前のアドレスには、同じ名前のページへ送るだけの HTML を置く。GitHub Pages は、無いページにはどのチャンネルでも
 * 直下の 404.html（一番新しい正式版のもの）を出すので、main の 404 の画面で送っても効かない。
 */
import { exists } from 'node:fs/promises';
import { join } from 'node:path';

import { LOCALES } from './locales';

export const NAJIMU = 'https://aozame-io.github.io/najimu/';

/** 図のエディターのガイドは、このサイトに残っている */
const STAYED = ['diagram', 'diagram-app'];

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

/** チャンネルの中の前のファイル → いまのアドレス。`channel` はそのチャンネルのアドレス */
export function movedPages(channel: string): Map<string, string> {
  const languages = ['', ...Object.keys(LOCALES).map((code) => `${code}/`)];
  return new Map([
    ...languages.flatMap((language) =>
      [...MOVED, ...STAYED].map((page) => {
        const site = STAYED.includes(page) ? channel : NAJIMU;
        return [`${language}ui/${fileOf(page)}`, site + language + page] as const;
      }),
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
 * `paths` はチャンネルのパス（直下は ''）、`site` はサイトの URL。置いたチャンネルを返す
 */
export async function forwardMoved(
  out: string,
  paths: readonly string[],
  site: string,
): Promise<string[]> {
  const checked = await Promise.all(
    paths.map(async (path) => ((await exists(join(out, path, 'ui/index.html'))) ? [] : [path])),
  );
  const without = checked.flat();
  await Promise.all(
    without.flatMap((path) =>
      [...movedPages(site + path)].map(([file, to]) =>
        Bun.write(join(out, path, file), forwardPage(to)),
      ),
    ),
  );
  return without;
}
