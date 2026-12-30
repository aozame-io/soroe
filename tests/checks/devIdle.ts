/**
 * dev サーバーを開いたまま長く置いたあとを確かめる（`mise run test:idle`）。ふだんの E2E は、立てて数秒で
 * 終わるので、次のことは見ていない:
 *
 *   1. `saves`    何百回も保存したあと、サーバーのメモリと開いているファイルが増え続けていないか
 *   2. `idle`     何もしないまま置いたあとの保存が、再読み込みなしで画面に届くか（その間に増えていないか）
 *   3. `sleep`    パソコンを閉じたときのように、サーバーが止まり、ページが回線を失ったあと、戻ったら保存が届くか
 *   4. `restart`  サーバーを起こし直したあと、開いたままのページに保存が届くか
 *
 * 相手は e2e/fixtures/hmr の写し（e2e/.idle/）。置く時間は IDLE_MINUTES（既定 1 分。週 1 の実行では長くする）、
 * 保存の回数は IDLE_SAVES（既定 150）。メモリと開いているファイルは Linux でだけ数える（/proc を読む）。
 *
 *   bun tests/checks/devIdle.ts [段の名前 ...]   既定は全部
 */
/* oxlint-disable no-await-in-loop -- 保存は 1 回ずつ、画面に届くのを待ってから次へ進む */
import { cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { chromium, type Page } from '@playwright/test';

const repo = resolve(import.meta.dir, '../..');
const dir = join(repo, 'e2e/.idle');
const story = join(dir, 'src/Greeting.stories.ts');
const PORT = 6230;
const base = `http://localhost:${String(PORT)}`;
const IDLE_MS = Number(process.env['IDLE_MINUTES'] ?? '1') * 60_000;
const SAVES = Number(process.env['IDLE_SAVES'] ?? '150');
const SLEEP_MS = 20_000;
/** 保存の山のあとに許す増え方。bun のヒープは波があるので、漏れ（保存 1 回ごとに増える）だけを拾う幅にする */
const MAX_GROWTH_MB = 200;
const MAX_NEW_FILES = 20;

type Server = { proc: Bun.Subprocess; stop: () => Promise<void> };

async function start(): Promise<Server> {
  const proc = Bun.spawn(['bun', 'src/cli.ts', 'dev', '--cwd', dir, '-p', String(PORT)], {
    cwd: repo,
    stdout: 'ignore',
    stderr: 'inherit',
    env: { ...process.env, EDITOR: 'true', VISUAL: '' },
  });
  const deadline = Date.now() + 60_000;
  // oxlint-disable-next-line no-restricted-syntax -- サーバーが立つまで、間を空けて順に確かめる
  while (Date.now() < deadline) {
    const ok = await fetch(`${base}/index.json`).then(
      (r) => r.ok,
      () => false,
    );
    if (ok)
      return {
        proc,
        stop: async () => {
          proc.kill();
          await proc.exited;
        },
      };
    await Bun.sleep(200);
  }
  proc.kill();
  throw new Error('dev サーバーが 60 秒で立ちませんでした');
}

type Use = { rssMb: number; files: number } | undefined;

/** `pid` と、その子や孫。CLI は設定を読んだあと、サーバーを子として起こし直すことがある。 */
async function family(pid: number): Promise<number[]> {
  const text = await readFile(`/proc/${String(pid)}/task/${String(pid)}/children`, 'utf8').catch(
    () => '',
  );
  const children = text.split(' ').filter(Boolean).map(Number);
  const below = await Promise.all(children.map((child) => family(child)));
  return [pid, ...below.flat()];
}

/** サーバー（子も含む）のメモリ（MB）と、開いているファイルの数。Linux でだけ分かる。 */
async function usage(pid: number): Promise<Use> {
  if (process.platform !== 'linux') return undefined;
  const all = await family(pid);
  const each = await Promise.all(
    all.map(async (one) => {
      const status = await readFile(`/proc/${String(one)}/status`, 'utf8').catch(() => '');
      const files = await readdir(`/proc/${String(one)}/fd`).catch(() => []);
      return { kb: Number(/^VmRSS:\s+(\d+)/mu.exec(status)?.[1] ?? '0'), files: files.length };
    }),
  );
  return {
    rssMb: Math.round(each.reduce((sum, one) => sum + one.kb, 0) / 1024),
    files: each.reduce((sum, one) => sum + one.files, 0),
  };
}

const said = (label: string, now: Use): void => {
  if (now !== undefined)
    console.error(`  ${label}: ${String(now.rssMb)} MB、開いているファイル ${String(now.files)}`);
};

function grew(label: string, before: Use, after: Use): void {
  if (before === undefined || after === undefined) return;
  const mb = after.rssMb - before.rssMb;
  const files = after.files - before.files;
  if (mb > MAX_GROWTH_MB)
    throw new Error(
      `${label}: メモリが ${String(mb)} MB 増えました（上限 ${String(MAX_GROWTH_MB)}）`,
    );
  if (files > MAX_NEW_FILES)
    throw new Error(`${label}: 開いているファイルが ${String(files)} 増えました`);
}

let count = 0;
/** ストーリーの名前を書き換えて、画面に届くのを待つ。`reloads` が false なら、再読み込みなしで届くこと。 */
async function save(page: Page, original: string, reloads = false): Promise<void> {
  count += 1;
  const name = `save ${String(count)}`;
  await page.evaluate(() => {
    document.documentElement.dataset['idleMarker'] = 'kept';
  });
  await writeFile(story, original.replace("name: 'world'", `name: '${name}'`));
  const root = page.frameLocator('#storybook-preview-iframe').locator('#storybook-root');
  await root.filter({ hasText: `Hello, ${name}!` }).waitFor({ timeout: 20_000 });
  const kept = await page.evaluate(() => document.documentElement.dataset['idleMarker']);
  if (!reloads && kept !== 'kept') throw new Error(`${name}: ページが再読み込みされました`);
}

async function main(only: string[]): Promise<void> {
  const wants = (step: string): boolean => only.length === 0 || only.includes(step);
  await rm(dir, { recursive: true, force: true });
  await cp(join(repo, 'e2e/fixtures/hmr'), dir, { recursive: true });
  const original = await readFile(story, 'utf8');
  let server = await start();
  const chrome = process.env['BUN_CHROME_PATH'];
  const browser = await chromium.launch(
    chrome === undefined || chrome === '' ? {} : { executablePath: chrome },
  );
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${base}/?path=/story/hmr-greeting--default`);
    await save(page, original, true);

    if (wants('saves')) {
      // はじめの保存でキャッシュが温まるので、少し回してから比べる
      // oxlint-disable-next-line no-restricted-syntax -- 保存は 1 回ずつ。前の保存が画面に届いてから次を保存する
      for (let i = 0; i < 20; i += 1) await save(page, original);
      const before = await usage(server.proc.pid);
      said('保存 20 回のあと', before);
      // oxlint-disable-next-line no-restricted-syntax -- 同上
      for (let i = 0; i < SAVES; i += 1) await save(page, original);
      const after = await usage(server.proc.pid);
      said(`さらに保存 ${String(SAVES)} 回のあと`, after);
      grew('saves', before, after);
      console.error('✓ saves');
    }

    if (wants('idle')) {
      const before = await usage(server.proc.pid);
      await Bun.sleep(IDLE_MS);
      const after = await usage(server.proc.pid);
      said(`${String(IDLE_MS / 60_000)} 分置いたあと`, after);
      grew('idle', before, after);
      await save(page, original);
      console.error('✓ idle');
    }

    if (wants('sleep')) {
      // 閉じたパソコン: サーバーは止まり、ページは回線を失う。開けると両方戻る
      server.proc.kill('SIGSTOP');
      await context.setOffline(true);
      await Bun.sleep(SLEEP_MS);
      server.proc.kill('SIGCONT');
      await context.setOffline(false);
      await Bun.sleep(3000);
      await save(page, original, true);
      // つなぎ直したあとは、また再読み込みなしで届く
      await save(page, original);
      console.error('✓ sleep');
    }

    if (wants('restart')) {
      await server.stop();
      await Bun.sleep(2000);
      server = await start();
      await Bun.sleep(3000);
      await save(page, original, true);
      await save(page, original);
      console.error('✓ restart');
    }
  } finally {
    await browser.close();
    await server.stop();
    await rm(dir, { recursive: true, force: true });
  }
}

await main(Bun.argv.slice(2));
