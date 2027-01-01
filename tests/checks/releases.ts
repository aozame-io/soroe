/**
 * npm に出した版で作ったカタログと、いまの Soroe のカタログを、比較（`compare`）で並べて確かめる（`mise run test:releases`）。
 *
 * 公開したカタログは作ったときのまま残り、あとの版の Soroe から「変更前」として開かれる。いまの版どうしの試験では、
 * 昔のカタログが読めなくなっても気づけない。そこで tests/fixtures/released を実物の古い版でビルドし、Chromium で見る。
 *
 *   1. いまのカタログの「変更前」に古いカタログを置く。同じオリジン（メッセージで伝える）と、別のオリジン
 *      （アドレスだけで伝える）の両方で、ストーリー・args・globals・スクロールが揃うか
 *   2. 揃えられない args があるときは、画面がそう言うか。黙って違うものを見せない
 *   3. 逆向きに、古いカタログの「変更前」に、いまのカタログを置いても読めるか
 *
 * 版は npm の一覧から選ぶ（一番古い正式版、マイナーごとに一番新しい正式版、alpha・beta・rc の一番新しい版）ので、
 * 版を出しても書き足さなくてよい。`bun tests/checks/releases.ts 0.0.3` のように、版を渡して試すこともできる。
 */
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { chromium, type Browser, type Page } from '@playwright/test';

const NAME = '@soroe/soroe';
/** `--compare` がある一番古い版。これより前は、古い側から比べられない */
const COMPARES_SINCE = '0.0.4';
const WAIT = 8000;

const repo = resolve(import.meta.dir, '../..');
const fixture = join(repo, 'tests/fixtures/released');

async function releasedVersions(): Promise<string[]> {
  const answer = await fetch(`https://registry.npmjs.org/${NAME}`);
  const { versions } = (await answer.json()) as { versions: Record<string, unknown> };
  const newestFirst = Object.keys(versions)
    .filter((v) => /^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/u.test(v))
    .toSorted((a, b) => Bun.semver.order(b, a));
  /** 正式版はマイナーごと、プレリリースはチャンネルごとに 1 つ */
  const group = (v: string): string =>
    v.includes('-') ? v.replace(/^.*-(?<channel>\w+)\..*$/u, '$1') : v.replace(/\.\d+$/u, '');
  const newest = newestFirst.filter(
    (v, i) => newestFirst.findIndex((o) => group(o) === group(v)) === i,
  );
  const oldest = newestFirst.findLast((v) => !v.includes('-'));
  return [...new Set([...newest, ...(oldest === undefined ? [] : [oldest])])];
}

async function run(cwd: string, ...args: string[]): Promise<void> {
  const child = Bun.spawn([process.execPath, ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code !== 0) throw new Error(`bun ${args.join(' ')}\n${out}${err}`);
}

/** 古い版を入れ、`site/<版>` にカタログを作る */
async function buildReleased(work: string, version: string): Promise<void> {
  const project = join(work, 'projects', version);
  await cp(fixture, project, { recursive: true });
  await writeFile(
    join(project, 'package.json'),
    JSON.stringify({ name: 'released', private: true, dependencies: { [NAME]: version } }),
  );
  await run(project, 'install', '--silent');
  const compare = Bun.semver.order(version, COMPARES_SINCE) >= 0 ? ['--compare', '../now'] : [];
  await run(project, 'x', '--bun', 'soroe', 'build', '-o', join(work, 'site', version), ...compare);
}

/** 別のオリジンからも読めるように配る。静的ホスティングと同じで、Soroe のものは何も通さない */
const serve = (dir: string) =>
  Bun.serve({
    port: 0,
    async fetch(req) {
      const path = decodeURIComponent(new URL(req.url).pathname);
      const file = Bun.file(join(dir, path.endsWith('/') ? `${path}index.html` : path));
      return (await file.exists())
        ? new Response(file, { headers: { 'access-control-allow-origin': '*' } })
        : new Response('', { status: 404 });
    },
  });

/** 満たされるまで待つ。だめなら、最後に見えたものを添えて落とす */
async function until(what: string, look: () => Promise<string>, ok: (seen: string) => boolean) {
  const end = Date.now() + WAIT;
  let seen = '';
  // oxlint-disable-next-line no-restricted-syntax -- 画面が追いつくまで、間を空けて順に見る
  while (Date.now() < end) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    seen = await look().catch(String);
    if (ok(seen)) return;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(50);
  }
  throw new Error(`${what}（見えたもの: ${seen}）`);
}

/** `address` のカタログを開き、「変更前」の枠が `before` の下のページを映すことを前提に、見る道具を返す */
function screen(page: Page, before: string) {
  const frame = () => page.frames().find((f) => f.url().startsWith(`${before}/iframe.html`));
  const text = async (): Promise<string> =>
    (await frame()?.evaluate(() => document.querySelector('#storybook-root')?.textContent ?? '')) ??
    '（枠が無い）';
  return {
    shows: (what: string, wanted: string) => until(what, text, (seen) => seen.includes(wanted)),
    text,
    frame,
    label: page.getByRole('textbox', { name: 'label', exact: true }),
  };
}

type Pair = { now: string; before: string; id: string; near: boolean };

/** いまのカタログから、古いカタログを見る */
async function fromNow(page: Page, { now, before, id, near }: Pair): Promise<void> {
  const s = screen(page, before);
  await page.goto(`${now}/?path=/story/card--primary&compare=slider&compareWith=${id}`);
  await s.shows('開いたストーリーが出ない', 'Hello / small / plain');

  await s.label.fill('Pay now');
  await s.shows('args が伝わらない', 'Pay now');

  // 伝わるか、伝わらないことを画面が言うか
  await s.label.fill('日本語 <b>');
  const told = page.getByText('may still show its own value of label');
  await until(
    '伝わらない args を、画面が言わない',
    async () => `${await s.text()}|${(await told.isVisible()) ? 'told' : ''}`,
    (seen) =>
      near ? seen.startsWith('日本語 <b>') && !seen.endsWith('told') : seen.endsWith('told'),
  );
  await s.label.fill('Hello');

  await page.getByRole('button', { name: /^Tone/u }).click();
  await page.getByText('loud', { exact: true }).click();
  await s.shows('globals が伝わらない', 'loud');

  await page.locator('[data-item="card--second"] > a').click();
  await s.shows('別のストーリーに移らない', 'Second');

  // 別のオリジンのスクロールは、相手の版が知っているときだけ揃う（0.0.4 から）
  if (!near) return;
  // 比べる相手が先に移ることがある。移る前にスクロールすると、次のストーリーは一番上から始まるので戻る
  const canvas = screen(page, now);
  await canvas.shows('キャンバスが別のストーリーに移らない', 'Second');
  await canvas.frame()?.evaluate(() => {
    scrollTo(0, 500);
  });
  await until(
    'スクロールが揃わない',
    async () => String(await s.frame()?.evaluate(() => scrollY)),
    (seen) => seen === '500',
  );
}

/** 古いカタログから、いまのカタログを見る */
async function fromReleased(page: Page, { now, before }: Pair): Promise<void> {
  const s = screen(page, now);
  await page.goto(`${before}/?path=/story/card--primary&compare=slider`);
  await s.shows('古いカタログから、いまのカタログが開かない', 'Hello / small / plain');
  await s.label.fill('Pay now');
  await s.shows('古いカタログの args が、いまのカタログに伝わらない', 'Pay now');
}

async function check(
  browser: Browser,
  name: string,
  look: (page: Page) => Promise<void>,
): Promise<string | undefined> {
  const context = await browser.newContext({ viewport: { width: 1300, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT);
  try {
    await look(page);
    console.error(`  ✓ ${name}`);
    return undefined;
  } catch (error) {
    return `✗ ${name}\n    ${error instanceof Error ? error.message : String(error)}`;
  } finally {
    await context.close();
  }
}

const given = process.argv.slice(2);
const versions = given.length > 0 ? given : await releasedVersions();
console.error(`比べる版: ${versions.join('、')}`);
const work = await mkdtemp(join(tmpdir(), 'soroe-releases-'));
const site = join(work, 'site');
await mkdir(site, { recursive: true });
const near = serve(site);
const far = serve(site);
const origin = ({ port }: { port: number | undefined }): string =>
  `http://localhost:${String(port)}`;
const chrome = process.env['BUN_CHROME_PATH'];
const browser = await chromium.launch(
  chrome === undefined || chrome === '' ? {} : { executablePath: chrome },
);
try {
  /** 選んだ時点の名前は `compareWith=` に使う形（数字と `-`）で書いておく */
  const id = (version: string): string => version.replaceAll('.', '-');
  const compare = versions.flatMap((v) => [
    '--compare',
    `near-${id(v)}=../${v}`,
    '--compare',
    `far-${id(v)}=${origin(far)}/${v}`,
  ]);
  await Promise.all([
    run(repo, 'src/cli.ts', 'build', '--cwd', fixture, '-o', join(site, 'now'), ...compare),
    ...versions.map((v) => buildReleased(work, v)),
  ]);
  const now = `${origin(near)}/now`;
  const beside = (v: string): Pair => ({
    now,
    before: `${origin(near)}/${v}`,
    id: `near-${id(v)}`,
    near: true,
  });
  const away = (v: string): Pair => ({
    now,
    before: `${origin(far)}/${v}`,
    id: `far-${id(v)}`,
    near: false,
  });
  const comparing = versions.filter((v) => Bun.semver.order(v, COMPARES_SINCE) >= 0);
  const results = await Promise.all([
    ...versions.map((v) =>
      check(browser, `${v}（同じオリジン）`, (page) => fromNow(page, beside(v))),
    ),
    ...versions.map((v) =>
      check(browser, `${v}（別のオリジン）`, (page) => fromNow(page, away(v))),
    ),
    ...comparing.map((v) =>
      check(browser, `${v} から、いまのカタログ`, (page) => fromReleased(page, beside(v))),
    ),
  ]);
  const failures = results.filter((r) => r !== undefined);
  if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  await Promise.all([near.stop(true), far.stop(true)]);
  await rm(work, { recursive: true, force: true });
}
