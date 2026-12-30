/**
 * PR の本文に書いた画面を、変更前（base）と変更後（PR）の両方で撮る（.github/workflows/review-shots.yml から）。
 *
 *   PR_BODY=<PR の本文> PR_TITLE=<題> PR_URL=<URL> bun scripts/ci/prShotsTake.ts <base のフォルダー> <PR のフォルダー> <写真の置き場>
 *
 * カタログごとに、両方のフォルダーで静的にビルドして `soroe preview` で配り、同じ場所を同じ大きさで撮る。
 * 日本語と中国語はウェブフォントで写し、変更後に端末の書体で描かれた字があれば、その画面は撮らずに訳を書く。
 * 一覧に操作（steps）があれば、開いたあとにその順で動かしてから撮る。video を頼まれた画面は、その間を動画にも撮る。
 * base に無いカタログやビルドできないものは、変更後だけになる。結果は <置き場>/shots.json（scripts/ci/prShots.ts が読む）。
 */
import { mkdir } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

import { chromium, type Browser, type Page } from '@playwright/test';

import { checkFonts, injectWebFonts } from '../media/screenshots/webFonts';
import type { ShotResult, Taken } from './prShots';
import { parseRecipe, type Shot, type Step } from './prShotsRecipe';

type Side = 'before' | 'after';
type Served = { url: string; stop: () => void };

/** ビルドと配信が始まるまでに待つ長さ */
const BUILD_MS = 180_000;
const READY_MS = 30_000;
const STEP_MS = 10_000;

async function serve(root: string, catalog: string, out: string, port: number): Promise<Served> {
  const cli = ['bun', 'src/cli.ts'];
  const build = Bun.spawn([...cli, 'build', '--cwd', catalog, '-o', out], {
    cwd: root,
    stdout: 'inherit',
    stderr: 'inherit',
    timeout: BUILD_MS,
  });
  if ((await build.exited) !== 0) throw new Error('ビルドできなかった');
  const preview = Bun.spawn([...cli, 'preview', '--cwd', catalog, '-o', out, '-p', String(port)], {
    cwd: root,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const url = `http://localhost:${String(port)}`;
  const until = Date.now() + READY_MS;
  // oxlint-disable-next-line no-restricted-syntax -- 立ち上がるまで順に確かめる
  while (Date.now() < until) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const ok = await fetch(url).then(
      (r) => r.ok,
      () => false,
    );
    if (ok) return { url, stop: () => preview.kill() };
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(250);
  }
  preview.kill();
  throw new Error('配信が始まらなかった');
}

async function act(page: Page, step: Step): Promise<void> {
  if ('press' in step) await page.keyboard.press(step.press);
  else if ('wait' in step) await page.waitForTimeout(step.wait);
  else {
    const root = step.frame ? page.locator('iframe').first().contentFrame() : page;
    const target = root.locator('click' in step ? step.click : step.hover).first();
    await ('click' in step
      ? target.click({ timeout: STEP_MS })
      : target.hover({ timeout: STEP_MS }));
  }
}

/** 写真（と、頼まれていれば動画）を撮る。動画のファイルの名前を返す */
async function take(
  browser: Browser,
  base: string,
  shot: Shot,
  file: string,
  side: Side,
): Promise<string | undefined> {
  const viewport = { width: shot.width, height: shot.height };
  const context = await browser.newContext({
    viewport,
    colorScheme: shot.dark ? 'dark' : 'light',
    reducedMotion: 'reduce',
    ...(shot.video ? { recordVideo: { dir: dirname(file), size: viewport } } : {}),
  });
  await injectWebFonts(context, 'ja');
  const page = await context.newPage();
  try {
    await page.goto(base + shot.path, { waitUntil: 'networkidle' });
    // 中のフレーム（preview）が描き終わるのを少し待つ
    await page.waitForTimeout(500);
    // oxlint-disable-next-line no-restricted-syntax -- 操作は書いた順に
    for (const step of shot.steps) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await act(page, step);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await page.waitForTimeout(300);
    }
    // 変更前は、書体の間違いを直す PR でも並べて見られるように、止めない
    if (side === 'after') await checkFonts(page);
    await page.screenshot({ path: file, fullPage: shot.fullPage });
  } finally {
    await context.close();
  }
  const video = page.video();
  if (video === null) return undefined;
  const name = file.replace(/\.png$/u, '.webm');
  await video.saveAs(name);
  await video.delete();
  return basename(name);
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export async function main([baseArg, headArg, outArg]: readonly string[]): Promise<number> {
  if (baseArg === undefined || headArg === undefined || outArg === undefined) {
    console.error(
      '使い方: bun scripts/ci/prShotsTake.ts <base のフォルダー> <PR のフォルダー> <写真の置き場>',
    );
    return 2;
  }
  const shots = parseRecipe(process.env['PR_BODY'] ?? '');
  const out = resolve(outArg);
  await mkdir(out, { recursive: true });
  const roots: Record<Side, string> = { before: resolve(baseArg), after: resolve(headArg) };
  const results: ShotResult[] = shots.map((s) => ({ ...s }));
  // 手元では、入っている Chromium を PW_CHROMIUM で指せる（bench と同じ）
  const executablePath = process.env['PW_CHROMIUM'];
  const browser = await chromium.launch(executablePath === undefined ? {} : { executablePath });
  let port = 6400;
  try {
    // oxlint-disable-next-line no-restricted-syntax -- カタログは 1 つずつ。ビルドを並べると遅く、ログも混ざる
    for (const catalog of new Set(shots.map((s) => s.catalog))) {
      // oxlint-disable-next-line no-restricted-syntax -- ビルドは 1 つずつ（並べると遅く、ログも混ざる）
      for (const side of ['before', 'after'] as const) {
        port += 1;
        const mine = results.flatMap((r, i) => (r.catalog === catalog ? [{ r, i }] : []));
        let served: Served | undefined;
        try {
          // oxlint-disable-next-line no-await-in-loop -- 同上
          served = await serve(roots[side], catalog, join(out, `build-${String(port)}`), port);
          // oxlint-disable-next-line no-restricted-syntax -- 同じページを順に撮る
          for (const { r, i } of mine) {
            const file = `${side}-${String(i + 1)}.png`;
            // oxlint-disable-next-line no-await-in-loop -- 同上
            const video = await take(browser, served.url, r, join(out, file), side);
            r[side] = file;
            if (video !== undefined) r[side === 'before' ? 'videoBefore' : 'videoAfter'] = video;
          }
        } catch (error) {
          const word = side === 'before' ? '変更前' : '変更後';
          mine.forEach(({ r }) => {
            if (r[side] === undefined)
              r.note = [r.note, `${word}: ${message(error)}`].filter(Boolean).join(' / ');
          });
        } finally {
          served?.stop();
        }
      }
    }
  } finally {
    await browser.close();
  }
  const taken: Taken = {
    title: `画面写真: ${process.env['PR_TITLE'] ?? 'PR'}`,
    url: process.env['PR_URL'] ?? '',
    results,
  };
  await Bun.write(join(out, 'shots.json'), `${JSON.stringify(taken, null, 2)}\n`);
  // 変更後が 1 枚も撮れないのは、書き方か PR の側の問題
  return results.length > 0 && results.every((r) => r.after === undefined) ? 1 : 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
