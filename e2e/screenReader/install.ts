/**
 * 読み上げの試験の用意（`mise run test:sr:install`）。OS に合った読み上げソフトと、それで読むブラウザを入れる。
 *
 * | OS      | 読み上げソフト | ブラウザ | この用意が OS に加える変更                                                  |
 * | ------- | -------------- | -------- | --------------------------------------------------------------------------- |
 * | Windows | NVDA           | Chromium | 無い。持ち運び版の NVDA を Guidepup のキャッシュに置くだけ                  |
 * | macOS   | VoiceOver      | Chromium | **ある。** VoiceOver を AppleScript で動かす許可など（下の `CHANGES`）      |
 * | Linux   | Orca           | Firefox  | **ある。** apt で Orca などを入れる（sudo）。Ubuntu 26.04 か Debian 13 から |
 *
 * OS に変更を加える macOS と Linux では、何を変えるかを先に出して止まる。読んでから `-- --yes` を付けて
 * もう一度起こす。CI（`CI` がある）では聞かずに進む。
 */
import { $ } from 'bun';

const CHANGES: Partial<Record<NodeJS.Platform, string[]>> = {
  darwin: [
    'VoiceOver を AppleScript から動かせるようにする（defaults write com.apple.VoiceOver4/default SCREnableAppleScript）',
    'VoiceOver の初回の案内を出さないようにする（com.apple.VoiceOverTraining doNotShowSplashScreen）',
    '音声入力が自動で有効になるのを止める（com.apple.HIToolbox AppleDictationAutoEnable）',
    'ターミナルや IDE（Terminal・iTerm・VS Code など）に、アクセシビリティ・キー入力の送信・フルディスクアクセス・' +
      'ほかのアプリ（VoiceOver・Finder・ブラウザ）の操作を許す行を、許可のデータベース（TCC.db）に足す。' +
      '足せなかったときは、試験の途中で macOS が出す許可のダイアログで許す',
    'VoiceOver の設定（読む速さなど）を、試験の間だけ Guidepup のものに替える（終わると戻る）',
  ],
  linux: [
    'apt-get で入れる（sudo）: orca・xvfb・xdotool・dbus-x11・dconf-cli・libglib2.0-bin・pulseaudio・python3-dasbus・x11-utils・xauth',
    'Firefox が要る OS のライブラリ（playwright install --with-deps firefox。sudo）',
  ],
};

const args = new Set(process.argv.slice(2));
const ci = process.env['CI'] !== undefined;
const changes = CHANGES[process.platform];

if (!['win32', 'darwin', 'linux'].includes(process.platform))
  throw new Error(
    `読み上げの試験は Windows・macOS・Linux でだけ動きます（今は ${process.platform}）`,
  );

if (changes !== undefined) {
  console.error('この用意は、この OS に次の変更を加えます:\n');
  changes.forEach((change) => {
    console.error(`  - ${change}`);
  });
  console.error(
    '\n詳しくは https://www.guidepup.dev/docs/guides/manual-voiceover-setup と node_modules/@guidepup/setup',
  );
  if (!ci && !args.has('--yes')) {
    console.error(
      '\nよければ `mise run test:sr:install -- --yes` でもう一度起こしてください。何も変えていません。',
    );
    process.exitCode = 1;
  }
}

if (process.exitCode !== 1) {
  const browser = process.platform === 'linux' ? 'firefox' : 'chromium';
  await $`bunx --bun guidepup setup ${ci ? ['--ci'] : []}`;
  // Windows の Bun では、Playwright がブラウザを落とす子プロセスを起こせない（パスをパッケージ名として読む）ので、Node で動かす
  const bunx = process.platform === 'win32' ? ['bunx'] : ['bunx', '--bun'];
  await $`${bunx} playwright install ${process.platform === 'linux' ? ['--with-deps'] : []} ${browser}`;
  await $`bunx --bun guidepup install`;
}
