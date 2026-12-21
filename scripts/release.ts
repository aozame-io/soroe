/**
 * 本体（@soroe/soroe）と packages/* を同じ版でそろえて npm に出す（.github/workflows/release.yml）。
 * 版の元は本体の package.json の version。packages/* は毎回その版で一緒に出す（変わっていなくても）。
 *
 *   bun scripts/release.ts version <上げ方>   全パッケージの version を一緒に上げる（mise run release:version）。上げ方は
 *                                             patch / minor / major / alpha / beta / rc / x.y.z / x.y.z-beta.N など
 *                                             （alpha・beta・rc はその段のプレリリース。例: 0.0.1 → beta → 0.0.2-beta.0 → beta →
 *                                             0.0.2-beta.1 → rc → 0.0.2-rc.0 → patch → 0.0.2）
 *   bun scripts/release.ts check              全パッケージの version が本体と同じか確かめる（lint:deps）
 *   bun scripts/release.ts step <前の版>      本体の version が前の版から正しく 1 段だけ進んだか確かめる（数字が飛んだら落とす）
 *   bun scripts/release.ts step-main          origin/main の版と比べて step する（lint:deps。origin/main が無ければ飛ばす）
 *   bun scripts/release.ts plan               本体の版が npm にまだ無いかを見る（GITHUB_OUTPUT に publish・version・url）
 *   bun scripts/release.ts publish            まだ出ていないパッケージを npm に出す。本体が先
 *   bun scripts/release.ts retag              正式版を出したら、それより古い版を指す alpha・beta・rc の dist-tag をその版に寄せる
 *   bun scripts/release.ts release            タグ v<版> と GitHub のリリースを作る（無ければ。gh を使う）
 *
 * publish と release は「npm やタグの今の状態」を見て足りない分だけを行うので、途中で落ちても
 * 同じコマンドで続きからやり直せる。
 * 依存のパッケージは使わない（release.yml の version・release ジョブは bun だけを入れて、bun install をしない）。
 */
/* oxlint-disable no-await-in-loop -- パッケージは 1 つずつ順に確かめて出す（本体が先。並べると順序が崩れ、どこで落ちたか読めない） */
import { appendFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import {
  annotate,
  distTags,
  exists,
  latestPublished,
  manifest,
  missingFromRegistry,
  packages,
  parseManifest,
  registryStatus,
  syncSourceVersion,
} from './releasePackages';
import { distTag, olderThanRelease, validStep, VERSION_RE } from './releaseVersion';

/**
 * 一般公開（0.1.0）をしたか。それまでは 0.0.x（とそのプレリリース）しか出させない（docs/PLAN.md の「バージョン」）。
 * 0.1.0 を出すと決めたときに、ここを true にする PR を版上げと一緒に出す
 */
const PUBLIC_RELEASE = false;

process.chdir(resolve(import.meta.dir, '..'));

async function check(): Promise<boolean> {
  const { version } = await manifest('.');
  // 0.0.1 から始めて、一般公開まではパッチだけを上げる（docs/PLAN.md）。プレリリースは alpha・beta・rc だけ
  if (!VERSION_RE.test(version)) {
    annotate(
      `version は x.y.z か x.y.z-(alpha|beta|rc).N の形にする（いま: ${version}）`,
      'package.json',
    );
    return false;
  }
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- 一般公開までは定数（true にする PR で切り替える）
  if (!PUBLIC_RELEASE && !version.startsWith('0.0.')) {
    annotate(
      `一般公開までは 0.0.x だけを出す（いま: ${version}）。0.1.0 を出すと決めたら scripts/release.ts の PUBLIC_RELEASE を true にする`,
      'package.json',
    );
    return false;
  }
  let ok = true;
  for (const dir of await packages()) {
    const { version: current } = await manifest(dir);
    if (current === version) continue;
    annotate(
      `version を本体と同じ ${version} にする（いま: ${current}）。mise run release:version で一緒に上げる`,
      `${dir}/package.json`,
    );
    ok = false;
  }
  return ok;
}

async function step(prev: string | undefined): Promise<boolean> {
  const { version: next } = await manifest('.');
  if (prev === undefined || prev === '') {
    // まだ何も出ていない: 最初の版は 0.0.1 だけ
    if (next === '0.0.1') return true;
    annotate(`最初の版は 0.0.1（いま: ${next}）`, 'package.json');
    return false;
  }
  if (next === prev || validStep(prev, next, PUBLIC_RELEASE)) return true;
  annotate(
    `${prev} の次に ${next} は出せない（数字が飛んでいるか、戻っている）。mise run release:version -- <patch|alpha|beta|rc> で上げる`,
    'package.json',
  );
  return false;
}

async function stepMain(): Promise<boolean> {
  const shown = await Bun.$`git show origin/main:package.json`.quiet().nothrow();
  if (shown.exitCode !== 0) {
    console.log('origin/main が無いので版の進み方は見ない');
    return true;
  }
  const base = parseManifest(shown.stdout.toString(), 'origin/main:package.json');
  return step(base.version);
}

/** npm version は package.json の書式を保ったまま version だけを書き換える（タグは Actions が打つ） */
async function npmVersion(args: string[], cwd = '.'): Promise<void> {
  await Bun.$`npm version ${args} --no-git-tag-version --ignore-scripts --no-workspaces-update`
    .cwd(cwd)
    .quiet();
}

async function bump(how: string | undefined): Promise<number> {
  if (how === undefined || how === '') {
    console.error('上げ方（patch / beta / x.y.z など）を渡す');
    return 2;
  }
  const { version: current } = await manifest('.');
  // 次の版の計算は npm の semver に任せる（本体で計算して、その版をほかのパッケージにそのまま書く）
  await npmVersion(['alpha', 'beta', 'rc'].includes(how) ? ['prerelease', '--preid', how] : [how]);
  const { version: next } = await manifest('.');
  if (!VERSION_RE.test(next)) {
    await npmVersion([current, '--allow-same-version']);
    console.error(`${next} は出せない形（x.y.z か x.y.z-(alpha|beta|rc).N）。元に戻した`);
    return 2;
  }
  for (const dir of await packages()) {
    if (dir === '.') continue;
    await npmVersion([next, '--allow-same-version'], dir);
    await syncSourceVersion(dir, next);
  }
  // bun.lock も workspaces の版を持っているので書き直す（CI は --frozen-lockfile で食い違いを落とす）
  await Bun.$`bun install`.quiet();
  console.log(
    `${current} → ${next}（npm の dist-tag: ${distTag(next)}。package.json・bun.lock・ESLint プラグインの meta をコミットする）`,
  );
  return 0;
}

/** GitHub Actions の出力（GITHUB_OUTPUT・GITHUB_STEP_SUMMARY）に足す。手元では何もしない */
async function appendEnvFile(variable: string, text: string): Promise<void> {
  const file = process.env[variable];
  if (file !== undefined && file !== '') await appendFile(file, text);
}

async function plan(): Promise<boolean> {
  // npm に出ている一番新しい版から、正しく 1 段だけ進んでいるか（まだ何も無ければ 0.0.1 だけ）
  if (!(await check()) || !(await step(await latestPublished()))) return false;
  const { name, version } = await manifest('.');
  const status = await registryStatus('.');
  if (status !== 200 && status !== 404) {
    annotate(`npm のレジストリから想定外の応答（${String(status)}）`);
    return false;
  }
  const unpublished = status === 404;
  // url: GitHub の環境（npm）に出す URL。公開した版の本体の npm のページ
  await appendEnvFile(
    'GITHUB_OUTPUT',
    `publish=${String(unpublished)}\nversion=${version}\nurl=https://www.npmjs.com/package/${name}/v/${version}\n`,
  );
  const line = `${name}@${version}: npm に未公開 = ${String(unpublished)}`;
  console.log(line);
  await appendEnvFile('GITHUB_STEP_SUMMARY', `${line}\n`);
  return true;
}

/** 全部のパッケージの files があるか（npm は files に書いたパスが無くても黙って飛ばすため） */
async function filesPresent(dirs: string[]): Promise<boolean> {
  let ok = true;
  for (const dir of dirs) {
    const { files } = await manifest(dir);
    for (const path of files) {
      if (await exists(join(dir, path))) continue;
      annotate(
        `files の ${path} が無い（生成物なら mise の postinstall で作られるはず）`,
        `${dir}/package.json`,
      );
      ok = false;
    }
  }
  return ok;
}

async function publishAll(): Promise<boolean> {
  // 公開の直前にもう一度、npm に出ている一番新しい版から数字を飛ばさずに進んでいるかを見る（飛んでいたら何も出さない）
  if (!(await check()) || !(await step(await latestPublished()))) return false;
  // 先に全部のパッケージの files を確かめる（1 つでも欠けていたら、どれも出さない）
  const dirs = await packages();
  if (!(await filesPresent(dirs))) return false;
  // --provenance: どのコミット・どのワークフローから作ったかの署名（GitHub Actions の OIDC）を付ける。
  // npm は非公開リポジトリからの provenance を受け付けず、付けると公開ごと落ちるので、公開リポジトリのときだけ付ける
  // （REPO_PRIVATE は release.yml が渡す。Trusted Publishing なら公開リポジトリでは付けなくても自動で付く）
  const provenance = process.env['REPO_PRIVATE'] === 'false' ? ['--provenance'] : [];
  // 本体が先（ほかのパッケージが peer で本体を指すため）
  for (const dir of dirs) {
    const pkg = await manifest(dir);
    if ((await registryStatus(dir)) === 200) {
      console.log(`${pkg.name}@${pkg.version} は公開済み`);
      continue;
    }
    if (dir === '.') {
      // workspaces は開発用。公開物に残すと yarn 1 が入れるときに警告を出すので、この作業ツリーの写しから外す
      const { workspaces: _w, '//workspaces': _c, ...rest } = pkg.raw;
      await writeFile('package.json', `${JSON.stringify(rest, null, 2)}\n`);
    }
    // --ignore-scripts: 公開の途中でライフサイクルスクリプトを走らせない
    // --tag: プレリリースは alpha・beta・rc、それ以外は latest（npm はプレリリースに --tag を求める）
    await Bun.$`npm publish --access public --ignore-scripts --tag ${distTag(pkg.version)} ${provenance}`.cwd(
      dir,
    );
  }
  return true;
}

/**
 * 正式版を出したあと、alpha・beta・rc の dist-tag がそれより古い版を指していたら正式版に寄せる。
 * npm i @soroe/soroe@beta が、もう出た正式版より古い beta を入れないようにするため。
 * 新しいプレリリース（例: 次の版の beta）を指している dist-tag は動かさない。無い dist-tag は作らない
 */
async function retag(): Promise<boolean> {
  const { version } = await manifest('.');
  if (version.includes('-')) {
    console.log(`${version} はプレリリースなので dist-tag は寄せない`);
    return true;
  }
  for (const dir of await packages()) {
    const { name } = await manifest(dir);
    const tags = await distTags(name);
    for (const tag of ['alpha', 'beta', 'rc']) {
      const pointed = tags[tag];
      if (pointed === undefined || !olderThanRelease(pointed, version)) continue;
      console.log(`${name}: ${tag} を ${pointed} から ${version} に寄せる`);
      // Trusted Publishing では、信頼の設定で「npm dist-tag を許可」にしておく（npm 11.21.0 以上）
      await Bun.$`npm dist-tag add ${`${name}@${version}`} ${tag}`;
    }
  }
  return true;
}

async function createRelease(): Promise<boolean> {
  const { version } = await manifest('.');
  const tag = `v${version}`;
  // 全部のパッケージが npm に出ていなければ、タグもリリースも作らない。
  // 出した直後は npm が処理中で数分 404 を返す（初めての名前ほど遅い）ので、少し待つ。待っても無ければ落とす
  // （黙って成功にすると、タグとリリースが無いまま気づかない。直ったら Release を手で起動し直す）
  const tries = Number(process.env['RELEASE_WAIT_TRIES'] ?? '40');
  const seconds = Number(process.env['RELEASE_WAIT_SECONDS'] ?? '15');
  for (let attempt = 1; ; attempt += 1) {
    const missing = await missingFromRegistry();
    if (missing.length === 0) break;
    if (attempt > tries) {
      annotate(
        `${missing.join(' ')} が npm に見えないので、${tag} のリリースは作らない（npm に出たら Release を手で起動し直す）`,
      );
      return false;
    }
    console.log(
      `${missing.join(' ')} はまだ npm に見えない。${String(seconds)} 秒待つ（${String(attempt)} 回目）`,
    );
    await Bun.sleep(seconds * 1000);
  }
  const view = await Bun.$`gh release view ${tag}`.quiet().nothrow();
  if (view.exitCode === 0) {
    console.log(`${tag} のリリースはもうある`);
    return true;
  }
  // プレリリース（-alpha / -beta / -rc）と、一般公開（0.1.0）までの 0.0.x は GitHub でもプレリリースにする
  const flags = version.includes('-') || version.startsWith('0.0.') ? ['--prerelease'] : [];
  // タグを打つ commit（release.yml が CI の通った commit を RELEASE_SHA で渡す）
  const releaseSha = process.env['RELEASE_SHA'] ?? '';
  const sha = releaseSha === '' ? (process.env['GITHUB_SHA'] ?? '') : releaseSha;
  await Bun.$`gh release create ${tag} --target ${sha} --title ${tag} --generate-notes ${flags}`;
  return true;
}

const USAGE =
  '使い方: bun scripts/release.ts version <patch|minor|major|alpha|beta|rc|x.y.z[-beta.N]> | check | step <前の版> | plan | publish | retag | release';

const commands: Record<string, ((arg: string | undefined) => Promise<boolean>) | undefined> = {
  check,
  step,
  'step-main': stepMain,
  plan,
  publish: publishAll,
  retag,
  release: createRelease,
};

async function main(): Promise<number> {
  const [command = '', arg] = process.argv.slice(2);
  if (command === 'version') return bump(arg);
  const run = commands[command];
  if (run === undefined) {
    console.error(USAGE);
    return 2;
  }
  return (await run(arg)) ? 0 : 1;
}

process.exitCode = await main();
