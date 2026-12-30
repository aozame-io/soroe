/**
 * サイトのギャラリーに載せる、公開プロジェクトのカタログ（site/gallery.ts の OPEN_SOURCE）を
 * site/.out/catalogs/<id>/ に作る（`mise run site:catalogs`）。
 *
 * - コミットと lockfile は固定（bench/oss/）。依存の install スクリプトは動かさない
 * - 非公式のビルドだと分かるように、カタログの名前に unofficial build と付け、検索には出さない
 * - 中に入っているものすべてのライセンスを、カタログごとの LICENSES.txt に集める。ライセンスの分からない
 *   パッケージや、決めた種類（ALLOWED）でないものが入ったら落とす
 * 使い方: bun scripts/site/siteCatalogs.ts [id...]（省くと全部）
 */
import { cp, mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { checkout, linkInto, overlay } from '../../bench/oss/checkout';
import { SOURCES, type SourceName } from '../../bench/oss/sources';
import { CATALOG_DIR, OPEN_SOURCE, type OpenSourceCatalog } from '../../site/gallery';
import { REPO } from '../../site/meta';

const root = resolve(import.meta.dir, '../..');
const out = join(root, 'site/.out', CATALOG_DIR);

/** 表記を付ければ再配布してよいライセンス。ほかのものが入ったら、読んでから足す */
const ALLOWED = new Set([
  'MIT',
  'ISC',
  'Apache-2.0',
  '0BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Unlicense',
]);

/** もとから変えたところ。Apache-2.0 は、変えたことを書くよう求めている */
const CHANGES: Record<SourceName, string> = {
  ark: 'The case of one CSS module import was corrected.',
  rs: 'react-aria-components was updated to 1.23.0.',
  radix: 'A stray comma was removed from a stylesheet of the stories.',
  swc: '',
};

/** 依存を入れるコマンド（リポジトリの中の、動かすフォルダとセットで） */
const INSTALL: Record<SourceName, { cwd: string; command: string[] } | undefined> = {
  ark: {
    cwd: '.',
    command: [process.execPath, 'install', '--frozen-lockfile', '--ignore-scripts'],
  },
  rs: {
    cwd: 'starters/tailwind',
    command: ['node', '.yarn/releases/yarn-4.18.0.cjs', 'install', '--immutable'],
  },
  radix: {
    cwd: '.',
    command: [
      process.execPath,
      'x',
      'pnpm@11.5.0',
      'install',
      '--frozen-lockfile',
      '--ignore-scripts',
    ],
  },
  swc: undefined,
};

const work = await mkdtemp(join(tmpdir(), 'soroe-catalogs-'));
const env = {
  ...process.env,
  // mise の shims は、このリポジトリの外では別の版の bun を起こす。いま動いている bun を先に見つけさせる
  PATH: `${dirname(process.execPath)}:${process.env['PATH'] ?? ''}`,
  YARN_ENABLE_SCRIPTS: 'false',
};

async function run(command: string[], cwd: string): Promise<void> {
  const code = await Bun.spawn(command, { cwd, env, stdout: 'inherit', stderr: 'inherit' }).exited;
  if (code !== 0) throw new Error(`${command.join(' ')} が落ちた（${String(code)}）`);
}

/** overlays の設定に、名前と noindex を足す */
async function writeConfig(dir: string, { name }: OpenSourceCatalog): Promise<void> {
  await rename(join(dir, 'soroe.config.ts'), join(dir, 'soroe.base.ts'));
  const extra = {
    title: `${name} (unofficial build)`,
    managerHead: '<meta name="robots" content="noindex">',
  };
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `import base from './soroe.base';\nexport default { ...base, ...${JSON.stringify(extra)} };\n`,
  );
}

type Manifest = {
  name: string;
  version: string;
  license?: string;
  author?: string | { name?: string };
  homepage?: string;
};

/** フォルダの中の、ライセンスと NOTICE の全文 */
async function legalTexts(dir: string): Promise<string[]> {
  const files = await readdir(dir);
  const names = files.filter((name) => /^(?:licen[cs]e|notice)/iu.test(name));
  return Promise.all(names.toSorted().map((name) => Bun.file(join(dir, name)).text()));
}

/** `…/node_modules/@scope/name/…` → パッケージのフォルダ。node_modules の外なら undefined */
function packageDir(input: string): string | undefined {
  return /^.*node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/u.exec(input)?.[0];
}

const RULE = `\n${'='.repeat(80)}\n`;

/** パッケージ 1 つ分の表記。node_modules の中のキャッシュなど、パッケージでないものは undefined */
async function packageNotice(dir: string): Promise<{ title: string; text: string } | undefined> {
  const file = Bun.file(join(dir, 'package.json'));
  if (!(await file.exists())) return undefined;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- node_modules の package.json（形は npm が保証する）
  const manifest = (await file.json()) as Manifest;
  const { name, version, license = 'unknown', author, homepage } = manifest;
  if (!ALLOWED.has(license)) throw new Error(`${name}@${version} のライセンスは ${license}`);
  const texts = await legalTexts(dir);
  const holder = typeof author === 'string' ? author : author?.name;
  // ライセンスのファイルを入れ忘れているパッケージもある。種類と作者と出どころを書く
  const text =
    texts.length > 0
      ? texts.map((part) => part.trim()).join('\n\n')
      : `This package declares the ${license} license and ships no license file.\n${[holder, homepage].filter(Boolean).join('\n')}`;
  return { title: `${name}@${version} (${license})`, text };
}

/** ビルドの記録（--stats-json）から、中に入っているものすべての表記を作る */
async function licenses(
  catalog: OpenSourceCatalog,
  repo: string,
  dir: string,
  stats: string,
): Promise<string> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Bun の metafile
  const { inputs } = (await Bun.file(stats).json()) as { inputs: Record<string, unknown> };
  const dirs = new Set(
    Object.keys(inputs).flatMap((input) => packageDir(resolve(dir, input)) ?? []),
  );
  const notices = await Promise.all([...dirs].map(packageNotice));
  const packages = new Map(
    notices.flatMap((notice) => (notice === undefined ? [] : [[notice.title, notice.text]])),
  );
  const { url, sha } = SOURCES[catalog.source];
  const own = await legalTexts(repo);
  if (own.length === 0) throw new Error(`${url} にライセンスのファイルが無い`);
  return [
    `${catalog.name}: unofficial build

Built from ${url}
commit ${sha}, folder ${catalog.dir}
by the Soroe project (${REPO}) to show its stories in Soroe. It is not made, reviewed or
endorsed by ${catalog.by}. Names and trademarks belong to their owners.

Changes: the Storybook configuration was replaced with one for Soroe. ${CHANGES[catalog.source]}

The license and notices of the project come first, then those of the packages in the build.`,
    `${catalog.name} (${catalog.license})\n\n${own.map((text) => text.trim()).join('\n\n')}`,
    ...[...packages].toSorted(([a], [b]) => a.localeCompare(b)).map((pair) => pair.join('\n\n')),
    `Soroe\n\n${await Bun.file(join(root, 'LICENSE')).text()}`,
    await Bun.file(join(root, 'THIRD_PARTY_NOTICES.md')).text(),
    await Bun.file(join(root, 'vendor/LICENSES.md')).text(),
  ].join(RULE);
}

async function build(catalog: OpenSourceCatalog, repo: string): Promise<void> {
  const { id, name } = catalog;
  const dir = join(repo, catalog.dir);
  overlay(catalog.overlay, work, dir);
  linkInto(dir, root);
  await writeConfig(dir, catalog);
  const dist = join(out, id);
  const stats = join(work, 'stats', id);
  const cli = join(root, 'src/cli.ts');
  await run([process.execPath, cli, 'build', '--stats-json', stats, '-o', dist], dir);

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- soroe が書いた index.json
  const { entries } = (await Bun.file(join(dist, 'index.json')).json()) as {
    entries: Record<string, { type: string }>;
  };
  const stories = Object.values(entries).filter(({ type }) => type === 'story').length;
  if (stories !== catalog.stories) {
    throw new Error(`${name} のストーリーは ${String(stories)} 個（site/gallery.ts を直す）`);
  }
  const text = await licenses(catalog, repo, dir, join(stats, 'preview-stats.json'));
  await Bun.write(join(dist, 'LICENSES.txt'), text);
}

const only = process.argv.slice(2);
const catalogs = OPEN_SOURCE.filter(({ id }) => only.length === 0 || only.includes(id));
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
try {
  // Tailwind のプラグイン（overlays/rac-tw の bunfig.toml が読む）
  const tools = join(work, 'wcdeps');
  await cp(join(root, 'bench/oss/wcdeps.package.json'), join(tools, 'package.json'));
  await cp(join(root, 'bench/oss/wcdeps.bun.lock'), join(tools, 'bun.lock'));
  await run([process.execPath, 'install', '--frozen-lockfile', '--ignore-scripts'], tools);
  /* oxlint-disable no-await-in-loop -- 1 つずつ。並べると CPU とネットワークを取り合い、ログも混ざる */
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ。並べると CPU とネットワークを取り合い、ログも混ざる
  for (const source of new Set(catalogs.map((catalog) => catalog.source))) {
    const install = INSTALL[source];
    if (install === undefined) throw new Error(`${source} の依存の入れ方が無い`);
    const repo = await checkout(source, work);
    await run(install.command, join(repo, install.cwd));
    // oxlint-disable-next-line no-restricted-syntax -- 同上
    for (const catalog of catalogs) if (catalog.source === source) await build(catalog, repo);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
