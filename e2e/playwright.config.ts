/**
 * ツール自体の画面（manager と preview）の E2E。`mise run test:e2e`（dev とビルドの両方）で回す。
 *
 * - プロジェクトは `dev` と `build` の 2 本。同じ spec を、dev サーバーと静的ビルドの配信の両方に当てる。
 *   片方だけ回すときは `E2E_MODE=dev` / `E2E_MODE=build`（立てるサーバーも減る）。
 * - Chrome は Playwright が入れたもの。別の Chromium を使うときは BUN_CHROME_PATH
 *   （`soroe test` と同じ変数）にパスを入れる。
 */
import { defineConfig, devices } from '@playwright/test';

import type { CatalogOptions } from './fixtures';
import { CATALOGS, commandOf, SERVERS, urlOf, type Mode } from './servers';

const ci = process.env['CI'] !== undefined;
const only = process.env['E2E_MODE'];
const modes: Mode[] = only === 'dev' || only === 'build' ? [only] : ['dev', 'build'];
const chrome = process.env['BUN_CHROME_PATH'];

export default defineConfig<CatalogOptions>({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  timeout: 30_000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: ci,
  // CI の揺れ（遅いランナー）だけを吸収する。手元では 1 回で落とす
  retries: ci ? 2 : 0,
  // CI は 2 vCPU。待ちの多い試験なので、既定（コア数の半分 = 1）より増やす
  ...(ci ? { workers: 2 } : {}),
  reporter: ci
    ? [['list'], ['github'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : 'list',
  outputDir: '../test-results',
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
    ...(chrome === undefined || chrome === '' ? {} : { launchOptions: { executablePath: chrome } }),
  },
  projects: modes.map((mode) => ({
    name: mode,
    use: { mode },
    // e2e/fixtures/hmr を使う spec は dev でだけ回す（ファイルを書き換えて dev サーバーが追いつくかを見るもの）
    ...(mode === 'build' ? { testIgnore: ['**/hmr.spec.ts', '**/managerFirstVisit.spec.ts'] } : {}),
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
