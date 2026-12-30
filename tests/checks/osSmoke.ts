/**
 * Soroe の一通りを、いま動いている OS の上で確かめる（`mise run test:os`）。Windows と macOS のランナー向け
 * （.github/workflows/os.yml）。ふだんの検査は Linux だけで回るので、パスの区切り・改行・シンボリックリンク・
 * プロセスの止め方のように OS で変わる所は、ここでしか見ていない。
 *
 * 小さい React のプロジェクトを作り、使う人と同じ順に CLI を起こす:
 *   1. `soroe init`   設定と見本のストーリーを書く
 *   2. `soroe index`  ストーリーを見つける
 *   3. `soroe build`  カタログをビルドする
 *   4. `soroe dev`    サーバーを起こして、ページとストーリーの一覧を取る。止める
 *   5. `soroe test`   見本のストーリーを実物の Chrome で描く
 * 続けて、パスを書き込む所の多い機能を同じプロジェクトで動かす:
 *   6. `mdx`      MDX のページを足してビルドする（変換した JS が、Soroe とページのファイルをパスで読む）
 *   7. `changed`  git のリポジトリにして、`soroe test --changed` が変えたファイルのストーリーだけを選ぶか
 *   8. `report`   `soroe test --visual --coverage` が画像とカバレッジを書くか
 * 最後に、プラグインがファイルを変換するレンダラー（`vue`・`svelte`・`angular`）で、init・build・test を通す。
 *
 * プロジェクトのフォルダの名前には空白を入れてある（Windows のユーザー名には空白がよくある）。
 *
 *   bun tests/checks/osSmoke.ts [段の名前 ...]   既定は全部。例: bun tests/checks/osSmoke.ts init build
 */
/* oxlint-disable no-await-in-loop -- 段は前の段が作ったものを使うので、1 つずつ順に走らせる */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repo = resolve(import.meta.dir, '../..');
const cliFile = join(repo, 'src/cli.ts');
const PORT = 6111;
const DEV_WAIT_MS = 60_000;

const exists = (path: string): Promise<boolean> => Bun.file(path).exists();

async function mustExist(...paths: string[]): Promise<void> {
  const found = await Promise.all(paths.map(exists));
  const missing = paths.filter((_, i) => found[i] !== true);
  if (missing.length > 0) throw new Error(`ファイルがありません: ${missing.join('、')}`);
}

/** CLI を起こして終わるのを待つ。出力はそのまま流す。0 以外で終わったら止める。 */
async function soroe(cwd: string, ...args: string[]): Promise<void> {
  console.error(`\n$ soroe ${args.join(' ')}`);
  const proc = Bun.spawn([process.execPath, cliFile, ...args], {
    cwd,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const code = await proc.exited;
  if (code !== 0)
    throw new Error(`soroe ${args.join(' ')} が終了コード ${String(code)} で終わりました`);
}

/** CLI を起こして、出力を流しながら文字でも受け取る。0 以外で終わったら止める。 */
async function soroeText(cwd: string, ...args: string[]): Promise<string> {
  console.error(`\n$ soroe ${args.join(' ')}`);
  const proc = Bun.spawn([process.execPath, cliFile, ...args], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const text = stdout + stderr;
  console.error(text);
  if (code !== 0)
    throw new Error(`soroe ${args.join(' ')} が終了コード ${String(code)} で終わりました`);
  return text;
}

/**
 * Soroe と `packages`（このリポジトリの node_modules にあるもの）が入っているプロジェクト。
 * node_modules はこのリポジトリのものを指す。
 */
async function project(packages: string[]): Promise<string> {
  // 名前に空白を入れる: パスをコードや設定に書き込む所が、空白で切れないかも一緒に見る
  const dir = await mkdtemp(join(tmpdir(), 'soroe os-'));
  await Bun.write(
    join(dir, 'package.json'),
    JSON.stringify({
      name: 'os-smoke',
      dependencies: Object.fromEntries(packages.map((name) => [name, '*'])),
    }),
  );
  const links = [
    ['@soroe/soroe', repo],
    ['@soroe/addon-mdx', join(repo, 'packages/addon-mdx')],
    ...packages.map((name) => [name, join(repo, 'node_modules', name)]),
  ];
  await Promise.all(
    links.map(async ([name = '', target = '']) => {
      await mkdir(join(dir, 'node_modules', name, '..'), { recursive: true });
      // Windows では、管理者でなくても張れる junction にする
      await symlink(target, join(dir, 'node_modules', name), 'junction');
    }),
  );
  return dir;
}

async function fetched(path: string): Promise<Response | undefined> {
  try {
    return await fetch(`http://localhost:${String(PORT)}${path}`);
  } catch {
    return undefined;
  }
}

/** dev サーバーを起こし、ページとストーリーの一覧が取れるのを見て、止める。 */
async function dev(dir: string): Promise<void> {
  console.error(`\n$ soroe dev --port ${String(PORT)}`);
  const proc = Bun.spawn([process.execPath, cliFile, 'dev', '--port', String(PORT)], {
    cwd: dir,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  try {
    const until = Date.now() + DEV_WAIT_MS;
    let page = await fetched('/');
    // oxlint-disable-next-line no-restricted-syntax -- 応答するまで、間を空けて順に確かめる
    while (page?.ok !== true) {
      if (proc.exitCode !== null)
        throw new Error(`soroe dev が終了コード ${String(proc.exitCode)} で終わりました`);
      if (Date.now() > until) throw new Error('soroe dev が 60 秒たっても応答しません');
      await Bun.sleep(250);
      page = await fetched('/');
    }
    const index = await fetched('/index.json');
    const text = (await index?.text()) ?? '';
    if (index?.ok !== true || !text.includes('example-button--primary'))
      throw new Error(`/index.json に見本のストーリーがありません: ${text.slice(0, 300)}`);
    const frame = await fetched('/iframe.html?id=example-button--primary');
    if (frame?.ok !== true)
      throw new Error(`/iframe.html が ${String(frame?.status)} を返しました`);
  } finally {
    proc.kill();
    await proc.exited;
  }
}

async function git(cwd: string, ...args: string[]): Promise<void> {
  const name = ['-c', 'user.name=os-smoke', '-c', 'user.email=os-smoke@example.com'];
  const proc = Bun.spawn(['git', ...name, ...args], { cwd, stdout: 'ignore', stderr: 'inherit' });
  const code = await proc.exited;
  if (code !== 0)
    throw new Error(`git ${args.join(' ')} が終了コード ${String(code)} で終わりました`);
}

const MDX_PAGE = `import { Canvas, Meta } from '@soroe/soroe/blocks';
import * as ExampleStories from '../src/stories/Example.stories';

<Meta title="Guides/Intro" />

# Intro

<Canvas of={ExampleStories.Primary} />
`;

/** 見本のストーリーの隣に、別のコンポーネントとそのストーリーを足す（--changed が選び分けるものを作る）。 */
async function secondStory(dir: string): Promise<string> {
  const part = join(dir, 'src/stories/Tag.tsx');
  await Bun.write(part, `export const Tag = () => <span>tag</span>;\n`);
  await Bun.write(
    join(dir, 'src/stories/Tag.stories.tsx'),
    `import { Tag } from './Tag';\nexport default { title: 'Example/Tag', component: Tag };\nexport const Plain = {};\n`,
  );
  return part;
}

/** プラグインがファイルを変換するレンダラーで、init・build・test を通す。 */
async function renderer(packages: string[], example: string): Promise<void> {
  const made = await project(packages);
  try {
    await soroe(made, 'init');
    await mustExist(join(made, 'bunfig.toml'), join(made, example));
    await soroe(made, 'build');
    await mustExist(join(made, 'catalog-static/index.html'));
    const text = await soroeText(made, 'test');
    if (!text.includes('2 passed, 0 failed'))
      throw new Error('見本のストーリー 2 本が通っていません');
  } finally {
    await rm(made, { recursive: true, force: true }).catch(() => undefined);
  }
}

const dir = await project(['react', 'react-dom']);
const out = join(dir, 'soroe-static');
const steps: Record<string, () => Promise<void>> = {
  init: async () => {
    await soroe(dir, 'init');
    await mustExist(join(dir, 'soroe.config.ts'), join(dir, 'src/stories/Example.stories.tsx'));
  },
  index: () => soroe(dir, 'index'),
  build: async () => {
    await soroe(dir, 'build', '-o', out);
    await mustExist(join(out, 'index.html'), join(out, 'iframe.html'), join(out, 'index.json'));
  },
  dev: () => dev(dir),
  test: () => soroe(dir, 'test'),
  mdx: async () => {
    const configFile = join(dir, 'soroe.config.ts');
    const config = await Bun.file(configFile).text();
    const withAddon = config
      .replace('defineConfig({', "defineConfig({ addons: ['@soroe/addon-mdx'],")
      .replace("stories: ['", "stories: ['docs/**/*.mdx', '");
    if (withAddon === config || !withAddon.includes('docs/**/*.mdx'))
      throw new Error('soroe.config.ts に MDX のアドオンとページを足せませんでした');
    await Bun.write(configFile, withAddon);
    await Bun.write(join(dir, 'docs/intro.mdx'), MDX_PAGE);
    // 変換した JS の import が読めないと、ビルドがここで落ちる
    await soroe(dir, 'build', '-o', out);
    const index = await Bun.file(join(out, 'index.json')).text();
    if (!index.includes('"guides-intro--docs"'))
      throw new Error('ビルドした index.json に MDX のページがありません');
  },
  changed: async () => {
    const part = await secondStory(dir);
    await Bun.write(join(dir, '.gitignore'), 'node_modules\nsoroe-static\ncatalog-*\ncoverage\n');
    await git(dir, 'init', '--quiet');
    await git(dir, 'add', '--all');
    await git(dir, 'commit', '--quiet', '--message', 'first');
    const none = await soroeText(dir, 'test', '--changed');
    if (!none.includes('testing 0 stories'))
      throw new Error('何も変えていないのに、ストーリーが選ばれました');
    await Bun.write(part, `export const Tag = () => <span>changed</span>;\n`);
    const one = await soroeText(dir, 'test', '--changed');
    if (!one.includes('Example/Tag') || one.includes('Example/Button'))
      throw new Error('変えたコンポーネントのストーリーだけが選ばれていません');
  },
  report: async () => {
    // --update: CI では、基準の無い画像は書かずに落とすのが既定
    await soroe(dir, 'test', '--visual', '--update', '--coverage');
    const shots = await Array.fromAsync(
      new Bun.Glob('__visual__/**/example-tag--plain.png').scan({ cwd: dir }),
    );
    if (shots.length !== 1) throw new Error('見た目の基準の画像がありません');
    const lcov = await Bun.file(join(dir, 'coverage/storybook/lcov.info')).text();
    // ファイルの名前は、Vitest の lcov と同じく、プロジェクトから見た、その OS のパス
    if (!lcov.includes(`SF:${join('src', 'stories', 'Tag.tsx')}\n`))
      throw new Error(`lcov.info に Tag.tsx がありません: ${lcov.slice(0, 300)}`);
  },
  vue: () => renderer(['vue'], 'src/stories/Button.vue'),
  svelte: () => renderer(['svelte'], 'src/stories/Button.svelte'),
  angular: () =>
    renderer(
      ['@angular/core', '@angular/common', '@angular/compiler', '@angular/platform-browser'],
      'src/stories/Example.stories.ts',
    ),
};

const asked = process.argv.slice(2);
const names = asked.length > 0 ? asked : Object.keys(steps);
const failed: string[] = [];
console.error(`${process.platform} ${process.arch}、bun ${Bun.version}、${dir}`);
// oxlint-disable-next-line no-restricted-syntax -- 前の段が作ったものを次の段が使うので、順に動かす
for (const name of names) {
  const step = steps[name];
  if (step === undefined)
    throw new Error(`段の名前が違います: ${name}（${Object.keys(steps).join(' ')}）`);
  try {
    await step();
    console.error(`✓ ${name}`);
  } catch (error) {
    // 1 つ落ちても先へ進む: OS ごとの不具合は、1 回の実行で全部知りたい
    failed.push(name);
    console.error(`✗ ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
await rm(dir, { recursive: true, force: true }).catch(() => undefined);
if (failed.length > 0) {
  console.error(`\n落ちた段: ${failed.join('、')}`);
  process.exitCode = 1;
} else console.error('\nすべての段が通りました');
