/**
 * Soroe UI のガイド（docs/ui/）の、ページの中で動く見本。`live` と書いたコードを、そのまま React で動かす
 * （読む人が見るコードと、動いているものを同じにするため）。見本は `export default` した部品 1 つ。
 *
 * サイトの CSS と混ざらないように iframe で出す。1 枚の HTML（`?show=<ページ>-<名前>`）を全部の見本で使う。
 */
import { rm } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';

import { buildCharts } from '../../packages/charts/build';
import { buildCode } from '../../packages/code/build';
import { buildIcons } from '../../packages/icons/build';
import { buildMaps, DATA as MAP_DATA } from '../../packages/maps/build';
import { buildMarkdown } from '../../packages/markdown/build';
import { buildUi, unstyled, unstyledEntry } from '../../packages/ui/build';
import { parseBlocks } from '../../scripts/docsSnippets';
import { exampleKey, EXAMPLES_DIR } from './markdown';

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Soroe UI example</title>
    <link rel="stylesheet" href="styles.css" />
    <style>
      body {
        padding: 24px;
        margin: 0;
        font: var(--soroe-text-m) / 1.45 var(--soroe-font);
        color: var(--soroe-text);
        background: var(--soroe-bg);
      }
      /* \`AppLayout\` は窓いっぱいになる。枠は中身に合わせて伸びるので、窓の高さのままだと伸び続ける */
      body:has(> #root .soroe-appLayout-app-layout) {
        padding: 0;
      }
      .soroe-appLayout-app-layout {
        min-height: 300px;
      }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="main.js"></script>
  </body>
</html>
`;

/** 見本を全部 `outdir` に束ねる。`temp` は途中のファイルを置く所で、react が見つかるようにリポジトリの中にする */
export async function buildExamples(docs: string, outdir: string, temp: string): Promise<string[]> {
  await Promise.all([outdir, temp].map((dir) => rm(dir, { recursive: true, force: true })));
  const ui = join(temp, 'ui');
  const icons = join(temp, 'icons');
  const charts = join(temp, 'charts');
  const maps = join(temp, 'maps');
  const markdown = join(temp, 'markdown');
  const code = join(temp, 'code');
  await Promise.all([
    buildUi(ui),
    buildIcons(icons),
    buildCharts(charts),
    buildMaps(maps),
    buildMarkdown(markdown),
    buildCode(code),
  ]);

  const shown = new Map<string, string>();
  const pages = await Array.fromAsync(new Bun.Glob('ui/**/*.md').scan({ cwd: docs }));
  const texts = await Promise.all(pages.map((page) => Bun.file(join(docs, page)).text()));
  const files = pages.flatMap((page, i) => {
    const blocks = parseBlocks(page, texts[i] ?? '');
    if (!blocks.some(({ attrs }) => attrs.has('live'))) return [];
    return blocks.flatMap(({ attrs, body }) => {
      const file = attrs.get('file');
      if (file === undefined || attrs.has('project')) return [];
      const path = join(temp, exampleKey(page), file);
      if (attrs.has('live')) shown.set(exampleKey(page, file), path);
      return [{ path, body }];
    });
  });
  // 同じ page に同じ file が 2 つあれば、後ろのほうを書く
  const bodies = new Map(files.map(({ path, body }) => [path, body]));
  await Promise.all([...bodies].map(([path, body]) => Bun.write(path, body)));
  const imports = [...shown].map(
    ([key, path]) => `${JSON.stringify(key)}: () => import(${JSON.stringify(path)}),`,
  );
  const entry = join(temp, 'main.tsx');
  await Bun.write(
    entry,
    `import { UiProvider } from '@soroe/ui/react';
import { createRoot } from 'react-dom/client';
const all: Record<string, () => Promise<{ default: () => React.ReactNode }>> = {
${imports.join('\n')}
};
const query = new URLSearchParams(location.search);
const Example = (await all[query.get('show') ?? '']?.())?.default;
const container = document.querySelector('#root');
if (Example !== undefined && container !== null) {
  const root = createRoot(container);
  const draw = (theme: string) =>
    root.render(
      <UiProvider locale="en-US" theme={theme === 'dark' ? 'dark' : 'light'}>
        <Example />
      </UiProvider>,
    );
  draw(query.get('theme') ?? 'light');
  addEventListener('message', ({ origin, data }) => {
    if (origin === location.origin && typeof data?.soroeTheme === 'string') draw(data.soroeTheme);
  });
}
`,
  );
  await Bun.build({
    entrypoints: [entry],
    outdir,
    minify: true,
    splitting: true,
    naming: { entry: '[name].[ext]', chunk: '[name]-[hash].[ext]' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      unstyled,
      {
        name: 'packed-ui',
        setup: (build) => {
          build.onResolve({ filter: /^@soroe\/ui\/\w+$/u }, ({ path }) => ({
            // CSS を読み込まないほう。スタイルは PAGE が styles.css をリンクする
            path: unstyledEntry(ui, basename(path)),
          }));
          build.onResolve({ filter: /^@soroe\/icons\/\w+$/u }, ({ path }) => ({
            path: join(icons, `${basename(path)}.js`),
          }));
          // 同じく CSS を読み込まないほう。中の `@soroe/ui/react` は、上の決まりで同じ 1 つになる
          build.onResolve({ filter: /^@soroe\/charts\/\w+$/u }, ({ path }) => ({
            path: join(charts, `${basename(path)}.server.js`),
          }));
          // 地図のデータ（light・detailed・japan）は、フレームワークによらない 1 つのファイル
          build.onResolve({ filter: /^@soroe\/maps\/[\w-]+$/u }, ({ path }) => ({
            path: join(
              maps,
              MAP_DATA.some((name) => name === basename(path))
                ? `${basename(path)}.js`
                : `${basename(path)}.server.js`,
            ),
          }));
          build.onResolve({ filter: /^@soroe\/markdown\/\w+$/u }, ({ path }) => ({
            path: join(markdown, `${basename(path)}.server.js`),
          }));
          // 言語ごとのファイル（highlight/）は、使う見本が出たときに読む
          build.onResolve({ filter: /^@soroe\/code\/\w+$/u }, ({ path }) => ({
            path: join(code, `${basename(path)}.server.js`),
          }));
          // リッチテキストのエディターは別の入口（編集のエンジンが入る）
          build.onResolve({ filter: /^@soroe\/markdown\/\w+\/rich$/u }, ({ path }) => ({
            path: join(markdown, `${basename(dirname(path))}.rich.server.js`),
          }));
        },
      },
    ],
  });
  const styles = await Promise.all(
    [ui, charts, maps, markdown, code].map((dir) => Bun.file(join(dir, 'styles.css')).text()),
  );
  await Bun.write(join(outdir, 'styles.css'), styles.join('\n'));
  await Bun.write(join(outdir, 'index.html'), PAGE);
  return [...shown.keys()];
}

type Response = {
  setHeader: (name: string, value: string) => void;
  end: (body: Uint8Array) => void;
};

async function send(path: string, response: Response, next: () => void): Promise<void> {
  const file = Bun.file(path);
  if (!(await file.exists())) {
    next();
    return;
  }
  response.setHeader('Content-Type', file.type);
  response.end(await file.bytes());
}

/** `mise run site:dev` で見本を出す Vite のプラグイン。見本を直したら、サーバーを起こし直す */
export const examplesInDev = (docs: string, cache: string) => ({
  name: 'soroe-ui-examples',
  apply: 'serve' as const,
  async configureServer(server: {
    middlewares: {
      use: (
        handler: (
          request: { url?: string | undefined },
          response: Response,
          next: () => void,
        ) => void,
      ) => void;
    };
  }) {
    const outdir = join(cache, 'ui-examples');
    await buildExamples(docs, outdir, join(cache, 'ui-examples-source'));
    server.middlewares.use((request, response, next) => {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost');
      if (!pathname.includes(`/${EXAMPLES_DIR}/`)) {
        next();
        return;
      }
      const name = extname(pathname) === '' ? 'index.html' : basename(pathname);
      void send(join(outdir, name), response, next);
    });
  },
});
