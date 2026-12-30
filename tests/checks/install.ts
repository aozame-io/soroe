/**
 * npm / pnpm / yarn で soroe を入れて、**手元に bun が無い状態で** 動くかを確かめる
 * （`mise run test:install`）。
 *
 *   bun tests/checks/install.ts [パッケージマネージャー@版 ...]   既定は下の DEFAULT_MANAGERS
 *
 * このスクリプト自体は bun で動くが、試すコマンドはすべて bun を外した PATH で起こす。
 * 1 つのパッケージマネージャーごとに、空のプロジェクトへ `npm pack` した tarball を入れて
 *   1. bun の実行ファイルを依存として落とさないこと（node_modules に @oven/bun-* が無い）
 *   2. bin の起動シム（bin/cli.js）が、bun が無いので初回に 1 回だけ取ってきて（bin/fetchBun.js）
 *      キャッシュに置き、本体を起こせるか（--version → init → index → build）。2 つ目からはキャッシュを使うか
 *   3. 承認の要るビルドスクリプトが無く、pnpm でもそのまま入るか（pnpm 11 以降は止めると失敗で終わる）
 * を見る。yarn 2 以降は、既定の PnP（node_modules を作らない）では直し方を出して止まることを確かめてから、
 * `nodeLinker: node-modules` にして同じことを確かめる（bun は PnP の zip を読めない）。
 * 最後に、PATH に新しい bun があればそちらを優先すること、取ってこられないときに直し方を出すことを npm で確かめる。
 *
 * Node と npx は、パソコン（CI ではランナー）に入っているものを使う（リポジトリの依存には Node を入れない）。
 * パッケージマネージャー本体は npx で版を指定して取ってくる（ここでしか使わず、版ごとに試したいので）。
 */
/* oxlint-disable no-await-in-loop -- パッケージマネージャーを 1 つずつ順に試す（取ってきた bun のキャッシュを次が使うかを見るので、順序に意味がある） */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';

import { declarations } from '../../scripts/release/declarations';
import { packTarball } from '../../scripts/release/packTarball';
import { NPM } from '../../scripts/release/releasePackages';
import { assertIncludes, bunlessPath, exists, fail, InstallCheckError } from './installHelpers';

type ShellArgs = Parameters<typeof Bun.$> extends [TemplateStringsArray, ...infer R] ? R : never;

const DEFAULT_MANAGERS = [NPM, 'pnpm@10.34.10', 'pnpm@12.31.0', 'yarn@1.22.22', 'yarn@4.19.0'];
const args = process.argv.slice(2);
const managers = args.length > 0 ? args : DEFAULT_MANAGERS;

const root = resolve(import.meta.dir, '../..');
const work = await mkdtemp(join(tmpdir(), 'soroe-install-'));

const realBun = Bun.which('bun');
// 試すコマンドは、bun を外した PATH で起こす
const cleanPath = await bunlessPath(work);

// NODE_PATH があると、プロジェクトの外（グローバル）に入った bun パッケージまで見えてしまう。
// 取ってきた bun の置き場所（SOROE_CACHE_DIR）はパッケージマネージャーをまたいで共有し、最初の 1 回だけ落とす
const { NODE_PATH: _nodePath, ...inherited } = process.env;
const baseEnv: Record<string, string | undefined> = {
  ...inherited,
  PATH: cleanPath,
  SOROE_CACHE_DIR: join(work, 'bun-cache'),
};

/** bun の無い PATH でコマンドを起こす。標準出力・標準エラーはそのまま流し、落ちたら止める */
function sh(cwd: string, env: Record<string, string | undefined> = {}) {
  return (strings: TemplateStringsArray, ...values: ShellArgs) =>
    Bun.$(strings, ...values)
      .cwd(cwd)
      .env({ ...baseEnv, ...env });
}

// --- tarball -----------------------------------------------------------------------
// 公開するのと同じ形で作る（型の宣言を入れ、package.json の exports がそれを指す。scripts/release/packTarball.ts）
process.chdir(root);
await declarations();
const tarball = await packTarball('.', work);
// MDX はアドオン（別パッケージ）。satteri（OS 別バイナリ）はこちらの依存
const addon = await packTarball('packages/addon-mdx', work);
console.log(`packed: ${tarball} ${addon}`);

const mdxPage = `import { Canvas, Meta } from '@soroe/soroe/blocks';
import * as ExampleStories from '../src/stories/Example.stories';

<Meta title="Guides/Intro" />

# Intro

<Canvas of={ExampleStories.Primary} />
`;

/** node_modules の中（深さ 4 まで）に @oven/bun-* があるか */
async function hasBunPackage(project: string): Promise<boolean> {
  const glob = new Bun.Glob('**/@oven/bun-*');
  // oxlint-disable-next-line no-restricted-syntax -- 見つけたところで、残りのフォルダを読まずに抜ける
  for await (const path of glob.scan({
    cwd: join(project, 'node_modules'),
    onlyFiles: false,
    followSymlinks: false,
  })) {
    if (path.replaceAll(/[^/]/gu, '').length < 4) return true;
  }
  return false;
}

// --- 1 つのパッケージマネージャーで確かめる ----------------------------------------
async function check(manager: string, firstFetch: boolean): Promise<string> {
  const name = manager.split('@')[0] ?? manager;
  const project = join(work, `project-${manager.replaceAll(/[@.]/gu, '-')}`);
  await mkdir(project, { recursive: true });
  console.log(`\n=== ${manager} ===`);
  await writeFile(
    join(project, 'package.json'),
    '{ "name": "install-check", "version": "0.0.0", "private": true }\n',
  );
  let env: Record<string, string> = {};
  // 版の無い `npm` は、npx で取り直さず、パソコンに入っているもの
  let pm = manager === 'npm' ? ['npm'] : ['npx', '--yes', manager];
  if (name === 'yarn' && !manager.startsWith('yarn@1.')) {
    // yarn 2 以降は npm では @yarnpkg/cli-dist という名前で配られている
    pm = ['npx', '--yes', '-p', `@yarnpkg/cli-dist@${manager.slice('yarn@'.length)}`, 'yarn'];
    // CI では yarn が既定で lockfile の書き換えを禁じる。ここでは新しく作るので許す
    env = { YARN_ENABLE_IMMUTABLE_INSTALLS: 'false' };
  }
  const run$ = sh(project, env);

  switch (name) {
    case 'npm': {
      const out = await run$`${pm} install --no-audit --no-fund ${tarball} ${addon} 2>&1`.text();
      process.stdout.write(out);
      // インストールスクリプトが無いこと（npm 11 は承認されていないものを警告する）
      if (out.includes('install-scripts')) fail('soroe にインストールスクリプトがあります');
      break;
    }
    case 'pnpm': {
      await run$`${pm} add ${tarball} ${addon}`;
      break;
    }
    case 'yarn': {
      // yarn 2 以降は既定が PnP（node_modules を作らない）。それもそのまま試す
      await writeFile(join(project, 'yarn.lock'), '');
      await run$`${pm} add ${`@soroe/soroe@file:${tarball}`} ${`@soroe/addon-mdx@file:${addon}`}`;
      if (!manager.startsWith('yarn@1.')) {
        const pnp = await run$`${pm} soroe --version`.quiet().nothrow();
        if (pnp.exitCode === 0) fail('PnP なのに止まりませんでした');
        const log = pnp.stderr.toString();
        process.stdout.write(log);
        assertIncludes(log, 'nodeLinker: node-modules', 'PnP のときの案内');
        await writeFile(join(project, '.yarnrc.yml'), 'nodeLinker: node-modules\n');
        await run$`${pm} install`;
      }
      break;
    }
    default: {
      fail(`知らないパッケージマネージャー: ${manager}`);
    }
  }

  let run = [...pm, 'exec', 'soroe'];
  if (name === 'npm') run = ['npx', '--no-install', 'soroe'];
  // yarn の run は node の置き場所を PATH に足す。そこに bun が並ぶ手元（npm -g で入れたなど）
  // では依存の bun を確かめられないので、.bin を直接起こす
  else if (name === 'yarn') run = ['node_modules/.bin/soroe'];

  if (await hasBunPackage(project)) fail('bun の実行ファイルが依存として入っています');

  const debug = await sh(project, { ...env, SOROE_DEBUG: '1' })`${run} --version`.quiet();
  const log = debug.stderr.toString();
  process.stdout.write(debug.stdout.toString() + log);
  const cache = baseEnv['SOROE_CACHE_DIR'] ?? '';
  assertIncludes(
    log,
    firstFetch ? `using bun from download: ${cache}/` : `using bun from cache: ${cache}/`,
    '--version のログ',
  );

  await run$`${run} init`;
  // MDX の docs ページ: アドオンを足し、その依存の satteri（OS 別バイナリ）だけで変換できるか（@mdx-js/mdx は入れない）
  const configPath = join(project, 'soroe.config.ts');
  const config = await readFile(configPath, 'utf8');
  const withAddon = config.replace(
    /^export default defineConfig\(\{/mu,
    "export default defineConfig({ addons: ['@soroe/addon-mdx'],",
  );
  assertIncludes(withAddon, '@soroe/addon-mdx', 'soroe.config.ts');
  await writeFile(configPath, withAddon);
  await mkdir(join(project, 'docs'), { recursive: true });
  await writeFile(join(project, 'docs/intro.mdx'), mdxPage);
  const index = await run$`${run} index`.text();
  assertIncludes(index, '"example-button--primary"', 'index');
  assertIncludes(index, '"guides-intro--docs"', 'index');
  await run$`${run} build --out catalog-static`;
  const built = ['catalog-static/index.html', 'catalog-static/index.json'];
  const found = await Promise.all(built.map((file) => exists(join(project, file))));
  const missing = built.filter((_, i) => found[i] !== true);
  if (missing.length > 0) fail(`${missing.join('、')} がありません`);
  console.log(`ok: ${manager}`);
  return project;
}

async function main(): Promise<void> {
  let npmProject: string | undefined;
  // oxlint-disable-next-line no-restricted-syntax -- パッケージマネージャーは 1 つずつ。並べるとネットワークを取り合い、ログも混ざる
  for (const [i, manager] of managers.entries()) {
    const project = await check(manager, i === 0);
    if (manager.startsWith('npm') && npmProject === undefined) npmProject = project;
  }
  if (npmProject === undefined) return;
  const project = npmProject;

  // --- PATH の bun が新しければそちらを使う -------------------------------------------
  if (realBun !== null) {
    console.log('\n=== PATH の bun を優先する ===');
    const out = await sh(project, {
      PATH: `${dirname(realBun)}${delimiter}${cleanPath}`,
      SOROE_DEBUG: '1',
    })`node_modules/.bin/soroe --version 2>&1`.text();
    process.stdout.write(out);
    assertIncludes(out, `using bun from path: ${realBun}`, '--version のログ');
    console.log('ok: PATH の bun');
  }

  // --- bun を取ってこられなかったときに直し方を出す --------------------------------------
  console.log('\n=== 取ってこられないときの案内 ===');
  // 空のキャッシュと、つながらないレジストリ（ネットワークに出られない CI の代わり）
  const emptyCache = join(work, 'empty-cache');
  const offline = await sh(project, {
    SOROE_CACHE_DIR: emptyCache,
    npm_config_registry: 'http://127.0.0.1:9/',
    npm_config_fetch_retries: '0',
  })`node_modules/.bin/soroe --version`
    .quiet()
    .nothrow();
  if (offline.exitCode === 0) fail('bun が無いのに動いてしまいました');
  const offlineLog = offline.stderr.toString();
  process.stdout.write(offlineLog);
  assertIncludes(offlineLog, 'Downloading Bun failed', '取ってこられないときの案内');
  assertIncludes(offlineLog, 'npm i -D @oven/bun-', '取ってこられないときの案内');
  console.log('ok: 取ってこられないときの案内');

  // --- 使う側が bun のパッケージを依存に入れておけば、取ってこずにそれを使う ---------------------
  console.log('\n=== 依存に入れた @oven/bun-* を使う ===');
  const probe = await sh(project)`node --input-type=module -e ${`
      import { platformPackages, systemProbe } from '${root}/bin/findBun.js';
      const p = systemProbe(() => ({ status: 1, stdout: '' }));
      console.log(platformPackages(p.platform, p.arch, p.isMusl())[0]);`}`.text();
  const name = probe.trim();
  const { version } = (await Bun.file(join(root, 'bin/bunDist.json')).json()) as {
    version: string;
  };
  const peer$ = sh(project, { SOROE_CACHE_DIR: emptyCache });
  await peer$`npm install --no-audit --no-fund -D ${`${name}@${version}`}`;
  const peer = await sh(project, {
    SOROE_CACHE_DIR: emptyCache,
    SOROE_DEBUG: '1',
  })`node_modules/.bin/soroe --version`.quiet();
  const peerLog = peer.stderr.toString();
  process.stdout.write(peer.stdout.toString() + peerLog);
  assertIncludes(
    peerLog,
    `using bun from package: ${await realpath(project)}/node_modules/${name}/`,
    '--version のログ',
  );
  if (await exists(join(emptyCache, `bun-${version}`))) fail('依存の bun があるのに取ってきました');
  console.log('ok: 依存に入れた @oven/bun-*');
}

try {
  await main();
} catch (error) {
  if (error instanceof InstallCheckError) {
    console.error(error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
