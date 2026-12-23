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
 *
 *   bun tests/osSmoke.ts [段の名前 ...]   既定は全部。例: bun tests/osSmoke.ts init build
 */
/* oxlint-disable no-await-in-loop -- 段は前の段が作ったものを使うので、1 つずつ順に走らせる */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repo = resolve(import.meta.dir, '..');
const cliFile = join(repo, 'src/cli.ts');
const PORT = 6111;
const DEV_WAIT_MS = 60_000;

const exists = (path: string): Promise<boolean> => Bun.file(path).exists();

async function mustExist(...paths: string[]): Promise<void> {
  for (const path of paths)
    if (!(await exists(path))) throw new Error(`ファイルがありません: ${path}`);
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

/** Soroe と React が入っているプロジェクト。node_modules はこのリポジトリのものを指す。 */
async function project(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-os-'));
  await Bun.write(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'os-smoke', dependencies: { react: '*', 'react-dom': '*' } }),
  );
  const links = [
    ['@soroe/soroe', repo],
    ['react', join(repo, 'node_modules/react')],
    ['react-dom', join(repo, 'node_modules/react-dom')],
  ];
  for (const [name = '', target = ''] of links) {
    await mkdir(join(dir, 'node_modules', name, '..'), { recursive: true });
    // Windows では、管理者でなくても張れる junction にする
    await symlink(target, join(dir, 'node_modules', name), 'junction');
  }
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

const dir = await project();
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
};

const asked = process.argv.slice(2);
const names = asked.length > 0 ? asked : Object.keys(steps);
const failed: string[] = [];
console.error(`${process.platform} ${process.arch}、bun ${Bun.version}、${dir}`);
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
