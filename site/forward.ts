/**
 * Soroe UI のドキュメントとカタログの入っていない版が、サイトの直下に出ているあいだの道案内。
 * 直下（例: 0.0.3）に /ui/ が無いと、npm の README などのリンクが切れる。載っている中で一番新しい版へ送る。
 * 直下の版に Soroe UI が入ったら、何もしない。
 */
import { exists } from 'node:fs/promises';
import { join } from 'node:path';

const UI_PAGE = /^(?:(?:[a-z]{2}\/)?ui\/.*|demo\/ui\/index)\.html$/u;

/** `#…` と `?…` も付けたまま送る。JavaScript が無ければページの頭へ */
const forwardPage = (to: string): string => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Soroe UI</title>
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="${to}" />
    <script>
      location.replace(${JSON.stringify(to)} + location.search + location.hash);
    </script>
    <meta http-equiv="refresh" content="1; url=${to}" />
  </head>
  <body>
    <a href="${to}">Soroe UI</a>
  </body>
</html>
`;

/** `out` は全チャンネルを置いたフォルダ、`paths` は直下より後ろのチャンネル（新しい版が先）、`site` はサイトの URL */
export async function forwardUi(
  out: string,
  paths: readonly string[],
  site: string,
): Promise<string[]> {
  if (await exists(join(out, 'ui/index.html'))) return [];
  const found = await Promise.all(
    paths.map(async (path) => ({ path, has: await exists(join(out, path, 'ui/index.html')) })),
  );
  const from = found.find(({ has }) => has)?.path;
  if (from === undefined) return [];
  const files = await Array.fromAsync(new Bun.Glob('**/*.html').scan({ cwd: join(out, from) }));
  const pages = files
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => UI_PAGE.test(file));
  await Promise.all(
    pages.map((page) =>
      Bun.write(
        join(out, page),
        forwardPage(site + from + page.replace(/(?:(^|\/)index)?\.html$/u, '$1')),
      ),
    ),
  );
  return pages.toSorted();
}
