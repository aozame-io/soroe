/**
 * 本物の読み上げソフトでの試験（`mise run test:sr`。用意は `mise run test:sr:install`）。
 *
 * - 読み上げソフトは OS のもの: Windows は NVDA、macOS は VoiceOver、Linux は Orca（Guidepup が起こす）。
 * - ブラウザは Chromium。Linux だけ Firefox（Orca が読めるのは、アクセシビリティの情報を既定で出す Firefox）。
 * - 読み上げソフトは OS に 1 つしか動かせないので、1 つずつ、窓を出して回す（`withGuidepup`）。
 * - PR の CI では回さない。毎日の実行（.github/workflows/screen-reader.yml）が回す。
 */
import { withGuidepup } from '@guidepup/playwright';
import { defineConfig, devices } from '@playwright/test';

import { SR_CATALOGS, srUrl } from './targets';

const ci = process.env['CI'] !== undefined;
const linux = process.platform === 'linux';

export default defineConfig(
  withGuidepup({
    testDir: '.',
    testMatch: '**/*.sr.ts',
    // 読み上げソフトを起こして止めるだけで 10 秒ほどかかる
    timeout: 120_000,
    expect: { timeout: 10_000 },
    forbidOnly: ci,
    // 読み上げソフトは OS ごと動かすので、たまに窓を取り損ねる。やり直して通った試験は、レポートの flaky に出る
    retries: ci ? 2 : 0,
    reporter: ci
      ? [['list'], ['github'], ['html', { open: 'never', outputFolder: '../../playwright-report' }]]
      : 'list',
    outputDir: '../../test-results',
    use: {
      ...devices[linux ? 'Desktop Firefox' : 'Desktop Chrome'],
      trace: 'retain-on-failure',
    },
    webServer: SR_CATALOGS.map((catalog) => ({
      command: `bun e2e/screenReader/serve.ts ${catalog}`,
      cwd: '../..',
      url: `${srUrl(catalog)}/index.json`,
      reuseExistingServer: !ci,
      timeout: 180_000,
      stdout: 'ignore' as const,
      stderr: 'pipe' as const,
    })),
  }),
);
