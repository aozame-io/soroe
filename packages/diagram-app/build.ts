/**
 * アプリを静的なファイルにする: `bun packages/diagram-app/build.ts <フォルダ>`（`mise run build:diagram-app`）。
 *
 * どのフォルダに置いても動くように、どのパスも相対で書く。サービスワーカーには、このビルドのファイルの一覧と、
 * 中身から作った名前を埋める。中身が変わると名前も変わり、インストール済みのアプリが次に開いたときに新しくなる。
 */
import { cp, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { ICONS, manifest } from './manifest';

const SRC = join(import.meta.dir, 'src');

async function bundle(config: Bun.BuildConfig): Promise<Bun.BuildArtifact[]> {
  const built = await Bun.build({ target: 'browser', minify: true, ...config });
  if (!built.success) throw new Error('the app was not built');
  return built.outputs;
}

/** 束ねて配る、他の人のコードのライセンス。MathJax と、その化学式の読み取り（どちらも Apache-2.0）。 */
async function licenses(): Promise<string> {
  const mathjax = await Bun.resolve('mathjax-full/LICENSE', join(import.meta.dir, '../diagram'));
  const parser = await Bun.resolve('mhchemparser/LICENSE.txt', dirname(mathjax));
  const [first, second] = await Promise.all([Bun.file(mathjax).text(), Bun.file(parser).text()]);
  return [
    `mathjax-full (https://www.mathjax.org)\n\n${first}`,
    `mhchemparser (https://github.com/mhchem/mhchemParser)\n\n${second}`,
  ].join('\n\n');
}

export async function buildApp(outdir: string): Promise<void> {
  await rm(outdir, { recursive: true, force: true });
  await bundle({
    entrypoints: [join(SRC, 'main.ts')],
    outdir,
    publicPath: './',
    // 数式を描く MathJax は大きいので、開いた図に数式があるときに読む別のファイルにする
    splitting: true,
    naming: {
      entry: '[name]-[hash].[ext]',
      asset: '[name]-[hash].[ext]',
      chunk: 'part-[hash].[ext]',
    },
  });
  const built = await Array.fromAsync(new Bun.Glob('*').scan({ cwd: outdir }));
  const named = (ending: string): string => {
    const found = built.find((file) => file.startsWith('main-') && file.endsWith(ending));
    if (found === undefined) throw new Error(`no ${ending} was built`);
    return `./${found}`;
  };
  const page = await Bun.file(join(SRC, 'index.html')).text();
  await Promise.all([
    Bun.write(
      join(outdir, 'index.html'),
      page
        .replace('./main.css', named('.css'))
        .replace('./main.ts', named('.js'))
        .replace(
          '</head>',
          '  <link rel="icon" href="./icon-192.png" />\n    <link rel="manifest" href="./manifest.webmanifest" />\n  </head>',
        ),
    ),
    licenses().then((text) => Bun.write(join(outdir, 'licenses.txt'), text)),
    Bun.write(join(outdir, 'manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`),
    ...[...new Set(ICONS.map(({ size }) => `icon-${String(size)}.png`))].map((file) =>
      cp(join(SRC, 'icons', file), join(outdir, file)),
    ),
  ]);

  const written = await Array.fromAsync(new Bun.Glob('*').scan({ cwd: outdir }));
  const files = written.toSorted();
  const hash = new Bun.CryptoHasher('sha256');
  for (const file of files) {
    const contents = Bun.file(join(outdir, file));
    // oxlint-disable-next-line no-await-in-loop -- 順番どおりに 1 つの値にまとめる
    const bytes = await contents.bytes();
    hash.update(file).update(bytes);
  }
  await bundle({
    entrypoints: [join(SRC, 'sw.ts')],
    outdir,
    define: {
      BUILD: JSON.stringify(hash.digest('hex').slice(0, 12)),
      // The page is asked for by its folder, never by its name
      FILES: JSON.stringify(files.map((file) => (file === 'index.html' ? './' : `./${file}`))),
    },
  });
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/diagram-app/build.ts <folder>');
  await buildApp(outdir);
}
