/**
 * ツール自体の画面（manager と preview）の E2E。`mise run test:e2e`（dev とビルドの両方）で回す。
 *
 * - プロジェクトは `dev` と `build` の 2 本。同じ spec を、dev サーバーと静的ビルドの配信の両方に当てる。
 *   片方だけ回すときは `E2E_MODE=dev` / `E2E_MODE=build`（立てるサーバーも減る）。
 * - ブラウザは Chromium。`E2E_BROWSER=webkit`（`mise run test:e2e:webkit`）で Safari のエンジン（WebKit）に、
 *   `E2E_BROWSER=firefox`（`mise run test:e2e:firefox`）で Firefox に替わる。
 * - Chrome は Playwright が入れたもの。別の Chromium を使うときは BUN_CHROME_PATH
 *   （`soroe test` と同じ変数）にパスを入れる。
 */
import { defineConfig, devices } from '@playwright/test';

import type { CatalogOptions } from './fixtures';
import { CATALOGS, commandOf, SERVERS, urlOf, type Mode } from './servers';

const ci = process.env['CI'] !== undefined;
const only = process.env['E2E_MODE'];
const modes: Mode[] = only === 'dev' || only === 'build' ? [only] : ['dev', 'build'];
const webkit = process.env['E2E_BROWSER'] === 'webkit';
const firefox = process.env['E2E_BROWSER'] === 'firefox';
/** Chromium でないエンジン。Chromium の回が見たものは繰り返さない */
const other = webkit || firefox;
/** e2e/fixtures/hmr を使う spec。ファイルを書き換えて dev サーバーが追いつくかを見るものなので、dev でだけ回す */
const HMR = ['**/hmr.spec.ts', '**/managerFirstVisit.spec.ts'];
/** Soroe UI の部品の試験。カタログの立て方では変わらないので、ビルドでだけ回す */
const UI = ['**/uiApp.spec.ts', '**/uiFiles.spec.ts', '**/uiIcons.spec.ts'];
/** 合成（refs）の試験。並べる相手がビルドしたカタログなので、ビルドでだけ回す */
const REFS = '**/refs.spec.ts';
const chrome = process.env['BUN_CHROME_PATH'];

/**
 * WebKit と Firefox では、画面の試験はビルドにだけ当て、dev では dev にしか無いもの（HMR とテストの実行）だけを見る。
 * dev とビルドの食い違いは Chromium の回で拾えるので、CI の時間を倍にしない。`E2E_MODE=dev` なら全部回す。
 */
function specsOf(mode: Mode): { testIgnore?: string[]; testMatch?: string[] } {
  if (mode === 'build') return { testIgnore: HMR };
  return other && only !== 'dev'
    ? { testMatch: [...HMR, '**/testWidget.spec.ts'] }
    : { testIgnore: [...UI, REFS] };
}

export default defineConfig<CatalogOptions>({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  timeout: 30_000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: ci,
  // CI ではやり直すが、やり直して通った試験（揺れ）があれば、その回は落とす。揺れを緑の陰に隠さない。
  // 落ちたら、その試験を直す（レポートの flaky に、どの試験かと 1 回目の失敗が出る）。手元では 1 回で落とす
  retries: ci ? 2 : 0,
  failOnFlakyTests: ci,
  // CI は 2 vCPU。待ちの多い試験なので、既定（コア数の半分 = 1）より増やす
  ...(ci ? { workers: 2 } : {}),
  reporter: ci
    ? [['list'], ['github'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : 'list',
  outputDir: '../test-results',
  use: {
    ...devices[webkit ? 'Desktop Safari' : firefox ? 'Desktop Firefox' : 'Desktop Chrome'],
    trace: 'retain-on-failure',
    ...(other || chrome === undefined || chrome === ''
      ? {}
      : { launchOptions: { executablePath: chrome } }),
  },
  projects: modes.map((mode) => ({
    name: mode,
    use: { mode },
    ...specsOf(mode),
  })),
  webServer: modes.flatMap((mode) =>
    CATALOGS.filter((c) => SERVERS[c].port[mode] !== 0).map((c) => ({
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
