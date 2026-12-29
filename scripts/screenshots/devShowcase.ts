/**
 * dev サーバーでしか出ない画面（サイドバーのテスト、編集中のファイルの印）を撮るための、
 * ショーケースの dev サーバー。
 *
 * 編集中の印は git の状態で決まるので、ショーケースの写しに小さな git リポジトリを作り、「コミット済み」と
 * 「いま」の差を決めておく。本物の作業ツリーで起こすと、手元の変更しだいで印が変わり、テストの結果も
 * 作業ツリーに残る。
 */
import { cp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join } from 'node:path';

import { copyFolder } from './copyFolder';

/**
 * コミットの後で手を入れるファイル。サイドバーでは、このコンポーネントのストーリーに「変更」の印が付く。
 * コメントだけの変更には印が付かないので、見た目に出ない属性を足す
 */
const EDITED = 'src/components/StatCard.tsx';
const EDIT = { from: '<div className="stat">', to: '<div className="stat" data-stat>' };
/** コミットの後で足すファイル。サイドバーでは「新規」の印が付く */
const ADDED = 'src/components/QuantityPicker.stories.tsx';

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => {
    server.listen(0, resolve);
  });
  const address = server.address();
  await new Promise((resolve) => {
    server.close(resolve);
  });
  if (address === null || typeof address === 'string') throw new Error('空いているポートが無い');
  return address.port;
}

export type DevShowcase = {
  url: string;
  /** 写しのフォルダ。ここのファイルを書き換えると、画面が追いつく */
  dir: string;
  stop: () => Promise<void>;
};

export async function startDevShowcase(root: string): Promise<DevShowcase> {
  // examples/ の中に置く。`../apps/shared` と、リポジトリの node_modules が同じ書き方で届く
  const dir = await copyFolder(root, 'dev');
  const from = join(root, 'examples/showcase');
  const git = async (...args: string[]): Promise<void> => {
    await Bun.$`git -c user.name=soroe -c user.email=soroe@example.com -c commit.gpgsign=false -c core.hooksPath=/dev/null ${args}`
      .cwd(dir)
      .quiet();
  };
  await rm(dir, { recursive: true, force: true });
  await cp(from, dir, { recursive: true });
  // 隣のカタログ（refs）は dev サーバーには無く、サイドバーに「読み込めません」と出るので外す
  const config = Bun.file(join(dir, 'soroe.config.ts'));
  const withRefs = await config.text();
  const withoutRefs = withRefs.replace(/\n {2}refs: \{\n(?: {4}.*\n)+ {2}\},\n/u, '\n');
  if (withoutRefs === withRefs) {
    throw new Error(
      'examples/showcase/soroe.config.ts の refs の書き方が変わった。devShowcase.ts も直す',
    );
  }
  await config.write(withoutRefs);
  await rm(join(dir, ADDED));
  await git('init', '--quiet', '--initial-branch=main');
  await git('add', '--all');
  await git('commit', '--quiet', '--message=before');
  await cp(join(from, ADDED), join(dir, ADDED));
  const edited = Bun.file(join(dir, EDITED));
  const committed = await edited.text();
  if (!committed.includes(EDIT.from)) {
    throw new Error(`${EDITED} が変わった。devShowcase.ts の EDIT も直す`);
  }
  await edited.write(committed.replace(EDIT.from, EDIT.to));

  const port = await freePort();
  const url = `http://localhost:${String(port)}`;
  const server = Bun.spawn(['bun', 'src/cli.ts', 'dev', '--cwd', dir, '--port', String(port)], {
    cwd: root,
    stdout: 'ignore',
    stderr: 'inherit',
  });
  const stop = async (): Promise<void> => {
    server.kill();
    await server.exited;
    await rm(dir, { recursive: true, force: true });
  };
  const deadline = Date.now() + 30_000;
  /* oxlint-disable no-await-in-loop -- 起きるまで順に確かめる */
  // oxlint-disable-next-line no-restricted-syntax -- 起きるまで順に確かめる
  while (Date.now() < deadline) {
    const answer = await fetch(`${url}/index.json`).catch(() => undefined);
    if (answer?.ok === true) return { url, dir, stop };
    await Bun.sleep(200);
  }
  /* oxlint-enable no-await-in-loop */
  await stop();
  throw new Error('ショーケースの dev サーバーが起きなかった');
}
