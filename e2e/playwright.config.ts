/**
 * ツール自体の画面（manager と preview）の E2E。`mise run test:e2e`（dev とビルドの両方）で回す。
 *
 * - プロジェクトは `dev` と `build` の 2 本。同じ spec を、dev サーバーと静的ビルドの配信の両方に当てる。
 *   片方だけ回すときは `E2E_MODE=dev` / `E2E_MODE=build`（立てるサーバーも減る）。
 * - ブラウザは Chromium。`E2E_BROWSER=webkit`（`mise run test:e2e:webkit`）で Safari のエンジン（WebKit）に、
 *   `E2E_BROWSER=firefox`（`mise run test:e2e:firefox`）で Firefox に替わる。
 * - PR の CI は Chromium で全部回し、WebKit ではエンジンで差が出やすい試験だけを回す（`E2E_PICKED=true`。
 *   `mise run test:e2e:webkit:picked` と `test:e2e:firefox:picked`。一覧は enginePicks.ts）。WebKit での全部は、版を上げる PR で、
 *   Firefox での全部は、毎日の実行（.github/workflows/extended.yml）で回す。
 * - 人が画面を見るための回は `E2E_WATCH`。`headed`（`mise run test:e2e:watch`）は 1 手ごとに `E2E_SLOW_MO` ミリ秒
 *   待ちながら進み、`ui`（`mise run test:e2e:ui`）は Playwright の UI モードで選んで回し、`record`
 *   （`mise run test:e2e:record`）は全部を録画して 1 枚のページにまとめる（recording.ts）。同じ試験を 2 度見せない
 *   ように、dev を相手にし、dev に無い試験だけをビルドで回す。`E2E_MODE` を付ければ、その片方だけになる。
 * - Chrome は Playwright が入れたもの。別の Chromium を使うときは BUN_CHROME_PATH
 *   （`soroe test` と同じ変数）にパスを入れる。
 */
import { defineConfig, devices } from '@playwright/test';

import { firefoxPicked, webkitPicked } from './enginePicks';
import type { CatalogOptions } from './fixtures';
import { CATALOGS, commandOf, SERVERS, urlOf, type Catalog, type Mode } from './servers';

const ci = process.env['CI'] !== undefined;
const watch = process.env['E2E_WATCH'];
const only = process.env['E2E_MODE'];
/** 1 手ごとに待つ時間（ミリ秒）。見ている人が目で追えるだけの長さにする */
const slowMo =
  watch === 'headed' || watch === 'record' ? Number(process.env['E2E_SLOW_MO'] ?? 300) : 0;
const record = watch === 'record';
const modes: Mode[] = only === 'dev' || only === 'build' ? [only] : ['dev', 'build'];
const webkit = process.env['E2E_BROWSER'] === 'webkit';
const firefox = process.env['E2E_BROWSER'] === 'firefox';
/** Chromium でないエンジン。Chromium の回が見たものは繰り返さない */
const other = webkit || firefox;
/** e2e/fixtures/hmr を使う spec。ファイルを書き換えて dev サーバーが追いつくかを見るものなので、dev でだけ回す */
const HMR = ['**/hmr.spec.ts', '**/managerFirstVisit.spec.ts'];
/** 合成（refs）の試験。並べる相手がビルドしたカタログなので、ビルドでだけ回す */
const REFS = '**/refs.spec.ts';
/** 人が見る回で、ビルドを相手に回すのは、dev に無い試験だけ */
const onlyRest = watch !== undefined && only !== 'build';
/** onlyRest のときにビルドから立てるカタログ。vanilla は refs が並べる相手 */
const REST: Catalog[] = ['refs', 'vanilla'];
const chrome = process.env['BUN_CHROME_PATH'];

/**
 * WebKit と Firefox では、画面の試験はビルドにだけ当て、dev では dev にしか無いもの（HMR とテストの実行）だけを見る。
 * dev とビルドの食い違いは Chromium の回で拾えるので、CI の時間を倍にしない。`E2E_MODE=dev` なら全部回す。
 */
function specsOf(mode: Mode): { testIgnore?: string[]; testMatch?: string[] } {
  if (mode === 'build' && onlyRest) return { testMatch: [REFS] };
  if (mode === 'build') return { testIgnore: HMR };
  return other && only !== 'dev'
    ? { testMatch: [...HMR, '**/testWidget.spec.ts'] }
    : { testIgnore: [REFS] };
}

function catalogsOf(mode: Mode): Catalog[] {
  if (mode === 'build' && onlyRest) return REST;
  return CATALOGS.filter((c) => SERVERS[c].port[mode] !== 0);
}

export default defineConfig<CatalogOptions>({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  ...(process.env['E2E_PICKED'] === 'true' ? { grep: firefox ? firefoxPicked : webkitPicked } : {}),
  // ゆっくり進める回は、待つ時間のぶんで時間切れにしない
  timeout: slowMo > 0 ? 300_000 : 30_000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: ci,
  // CI ではやり直すが、やり直して通った試験（揺れ）があれば、その回は落とす。揺れを緑の陰に隠さない。
  // 落ちたら、その試験を直す（レポートの flaky に、どの試験かと 1 回目の失敗が出る）。手元では 1 回で落とす
  retries: ci ? 2 : 0,
  failOnFlakyTests: ci,
  // CI は 4 vCPU（公開リポジトリのランナー）。待ちの多い試験なので、既定（コア数の半分）より増やす
  ...(ci ? { workers: 4 } : {}),
  reporter: ci
    ? [['list'], ['github'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : record
      ? [['list'], ['./recording.ts']]
      : 'list',
  outputDir: '../test-results',
  use: {
    ...devices[webkit ? 'Desktop Safari' : firefox ? 'Desktop Firefox' : 'Desktop Chrome'],
    trace: 'retain-on-failure',
    // 録画には、ポインターと、何をしたかも写す。上に出すとツールバーが隠れるので、下に出す
    ...(record
      ? {
          video: {
            mode: 'on' as const,
            size: { width: 1280, height: 720 },
            show: {
              actions: {
                duration: 300,
                position: 'bottom-right' as const,
                style: { title: 'font-size: 13px' },
              },
            },
          },
        }
      : {}),
    launchOptions: {
      slowMo,
      ...(other || chrome === undefined || chrome === '' ? {} : { executablePath: chrome }),
    },
  },
  projects: modes.map((mode) => ({
    name: mode,
    use: { mode },
    ...specsOf(mode),
  })),
  webServer: modes.flatMap((mode) =>
    catalogsOf(mode).map((c) => ({
      command: commandOf(c, mode),
      cwd: '..',
      url: `${urlOf(c, mode)}/index.json`,
      reuseExistingServer: !ci,
      timeout: 60_000,
      stdout: 'ignore' as const,
      stderr: 'pipe' as const,
      // 「エディタで開く」が手元のエディタを開かないように、何もしない `true` をエディタにする
      env: { EDITOR: 'true', VISUAL: '' },
    })),
  ),
});
