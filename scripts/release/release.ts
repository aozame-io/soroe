/**
 * 本体（@soroe/soroe）と packages/* を同じ版でそろえて npm に出す（.github/workflows/release.yml）。
 * 版の元は本体の package.json の version。packages/* は毎回その版で一緒に出す（変わっていなくても）。
 *
 *   bun scripts/release/release.ts version <上げ方>   全パッケージの version を一緒に上げる（mise run release:version）。上げ方は
 *                                             patch / minor / major / alpha / beta / rc / x.y.z / x.y.z-beta.N など
 *                                             （alpha・beta・rc はその段のプレリリース。例: 0.0.2 と 0.1.0-alpha.3 が
 *                                             出ていれば、alpha → 0.1.0-alpha.4、patch → 0.0.3）
 *   bun scripts/release/release.ts check              全パッケージの version が本体と同じか確かめる（lint:deps）
 *   bun scripts/release/release.ts step <前の版>      本体の version が、前の版と npm に出ている版の次に出してよい版か確かめる
 *                                             （数字が飛んだら落とす。決まりは releaseVersion.ts の allowedNext）
 *   bun scripts/release/release.ts step-main          origin/main の版と比べて step する（lint:deps。origin/main が無いか npm を読めなければ飛ばす）
 *   bun scripts/release/release.ts plan               本体の版が npm にまだ無いかを見る（GITHUB_OUTPUT に publish・version・url）
 *   bun scripts/release/release.ts approved           これから正式版を出すなら、その PR を人が承認したか確かめる（gh を使う）
 *   bun scripts/release/release.ts pack               公開する tarball を全パッケージ分、release-tarballs/ に作る（先に scripts/release/declarations.ts）
 *   bun scripts/release/release.ts publish            pack が作った tarball のうち、まだ出ていないものを npm に出す。本体が先
 *   bun scripts/release/release.ts retag              出した版より古い版を指す dist-tag を、その版に寄せる（決まりは releaseVersion.ts の tagsToMove）
 *   bun scripts/release/release.ts release            タグ v<版> と GitHub のリリースを作る（無ければ。gh を使う）
 *
 * publish と release は「npm やタグの今の状態」を見て足りない分だけを行うので、途中で落ちても
 * 同じコマンドで続きからやり直せる。
 * 依存のパッケージは使わない（release.yml の version・publish・release ジョブは bun だけを入れて、bun install をしない）。
 */
/* oxlint-disable no-await-in-loop -- パッケージは 1 つずつ順に確かめて出す（本体が先。並べると順序が崩れ、どこで落ちたか読めない） */
import { appendFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { packTarball } from './packTarball';
import {
  annotate,
  distTags,
  filesPresent,
  mainVersion,
  manifest,
  NPM,
  packages,
  packagesAligned,
  publishedVersions,
  registryStatus,
  syncSourceVersion,
  unpublished,
  unregistered,
  versioned,
  waitForRegistry,
} from './releasePackages';
import { approved } from './releaseRecords';
import { checkedPackages, TARBALLS } from './releaseTarballs';
import {
  allowedBeforePublic,
  allowedNext,
  distTag,
  nextVersion,
  previousOf,
  tagsToMove,
  VERSION_RE,
} from './releaseVersion';

/**
 * 一般公開（0.1.0）をしたか。false のあいだは 0.0.x（とそのプレリリース）と 0.1.0 のプレリリースしか出させない。
 * 正式版の 0.1.0 を出す PR で true にした（docs/PLAN.md の「バージョン」）
 */
const PUBLIC_RELEASE = true;

process.chdir(resolve(import.meta.dir, '../..'));

async function check(): Promise<boolean> {
  const { name, version } = await manifest('.');
  // 0.0.1 から始めて、一般公開まではパッチだけを上げる（docs/PLAN.md）。プレリリースは alpha・beta・rc だけ
  if (!VERSION_RE.test(version)) {
    annotate(
      `version は x.y.z か x.y.z-(alpha|beta|rc).N の形にする（いま: ${version}）`,
      'package.json',
    );
    return false;
  }
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- 一般公開までは定数（true にする PR で切り替える）
  if (!PUBLIC_RELEASE && !allowedBeforePublic(version)) {
    annotate(
      `一般公開までは 0.0.x と 0.1.0 のプレリリースだけを出す（いま: ${version}）。正式版の 0.1.0 を出すと決めたら scripts/release/release.ts の PUBLIC_RELEASE を true にする`,
      'package.json',
    );
    return false;
  }
  return packagesAligned(name, version);
}

/** 本体の版が、出ている版の次に出してよい版か。落とすときは理由を出す */
async function follows(published: string[]): Promise<boolean> {
  const { version: next } = await manifest('.');
  if (allowedNext(published, next, PUBLIC_RELEASE)) {
    // 途中まで出して止まらないように、出す前に確かめる
    const names = await unregistered();
    if (names.length === 0) return true;
    annotate(
      `${names.join(' ')} がまだ npm に無い。先に名前を作って信頼を設定する（docs/RELEASE.md の「パッケージを足すとき」）`,
    );
    return false;
  }
  annotate(
    `${next} は出せない（数字が飛んでいるか、戻っているか、もう出ている）。mise run release:version -- <patch|alpha|beta|rc> で上げる`,
    'package.json',
  );
  return false;
}

async function step(prev: string | undefined): Promise<boolean> {
  const { version: next } = await manifest('.');
  if (next === prev) return true;
  const published = await publishedVersions();
  // 前の版（main の版）は、マージされただけでまだ npm に無いことがある
  return follows(prev === undefined || prev === '' ? published : [...published, prev]);
}

async function stepMain(): Promise<boolean> {
  const base = await mainVersion();
  if (base === undefined) {
    console.log('origin/main が無いので版の進み方は見ない');
    return true;
  }
  const { version } = await manifest('.');
  if (version === base) return true;
  try {
    return await step(base);
  } catch (error) {
    // 手元の検査は npm に届かなくても通す。PR（ci.yml の version ジョブ）と Release では落とす
    console.log(`版の進み方は見ない: ${String(error)}`);
    return true;
  }
}

/** Release での確かめ。本体だけ出て止まったときは、同じ版で続きから出せるように通す */
async function stepPublished(): Promise<boolean> {
  const { version } = await manifest('.');
  const published = await publishedVersions();
  return published.includes(version) || follows(published);
}

async function bump(how: string | undefined): Promise<number> {
  if (how === undefined || how === '') {
    console.error('上げ方（patch / beta / x.y.z など）を渡す');
    return 2;
  }
  const { version: current } = await manifest('.');
  // main の版は、マージされただけでまだ npm に無いことがあるので足す
  const known = [...(await publishedVersions()), (await mainVersion()) ?? current];
  const next = nextVersion(known, how, PUBLIC_RELEASE);
  if (next === undefined) {
    console.error(`${how} で上げられる版が無い（決まりは docs/RELEASE.md の「版の上げ方」）`);
    return 2;
  }
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ書き換える。落ちたら、そこから先の版を書き換えない
  for (const dir of await versioned()) {
    // package.json の書式を保ったまま、version だけを書き換える（タグは Actions が打つ）
    await Bun.$`bun pm version ${next} --no-git-tag-version --ignore-scripts --allow-same-version`
      .cwd(dir)
      .quiet();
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
  if (!(await check()) || !(await stepPublished())) return false;
  const { name, version } = await manifest('.');
  const missing = await unpublished(['.']);
  const isNew = missing.length > 0;
  // url: GitHub の環境（npm）に出す URL。公開した版の本体の npm のページ
  await appendEnvFile(
    'GITHUB_OUTPUT',
    `publish=${String(isNew)}\nversion=${version}\nurl=https://www.npmjs.com/package/${name}/v/${version}\n`,
  );
  const line = `${name}@${version}: npm に未公開 = ${String(isNew)}`;
  console.log(line);
  await appendEnvFile('GITHUB_STEP_SUMMARY', `${line}\n`);
  return true;
}

/** 公開する tarball を全部作る。依存とビルドのコードが動くので、公開の権限を持たないジョブで動かす */
async function packAll(): Promise<boolean> {
  const dirs = await packages();
  // 先に全部のパッケージの files を確かめる（1 つでも欠けていたら、どれも作らない）
  if (!(await check()) || !(await filesPresent(dirs))) return false;
  // npx が同じ npm を同時に取りに行かないように、1 つずつ包む
  await Array.fromAsync(dirs, (dir) => packTarball(dir, TARBALLS));
  return true;
}

async function publishAll(): Promise<boolean> {
  // 公開の直前にもう一度、npm に出ている版の次に出してよい版かを見る（だめなら何も出さない）
  if (!(await check()) || !(await stepPublished())) return false;
  // 先に全部の tarball を確かめる（1 つでも合わなければ、どれも出さない）
  const checked = await checkedPackages(await packages(), TARBALLS);
  // --provenance: どのコミット・どのワークフローから作ったかの署名（GitHub Actions の OIDC）を付ける。
  // npm は非公開リポジトリからの provenance を受け付けず、付けると公開ごと落ちるので、公開リポジトリのときだけ付ける
  // （REPO_PRIVATE は release.yml が渡す。Trusted Publishing なら公開リポジトリでは付けなくても自動で付く）
  const provenance = process.env['REPO_PRIVATE'] === 'false' ? ['--provenance'] : [];
  // oxlint-disable-next-line no-restricted-syntax -- 本体が先（ほかのパッケージが peer で本体を指すため）。前のものが公開できてから次を出す
  for (const { dir, unpacked } of checked) {
    const pkg = await manifest(dir);
    if ((await registryStatus(dir)) === 200) {
      console.log(`${pkg.name}@${pkg.version} は公開済み`);
      continue;
    }
    // --ignore-scripts: 公開の途中でライフサイクルスクリプトを走らせない
    // --tag: プレリリースは alpha・beta・rc、それ以外は latest（npm はプレリリースに --tag を求める）
    await Bun.$`npx --yes ${NPM} publish ${unpacked} --access public --ignore-scripts --tag ${distTag(pkg.version)} ${provenance}`;
  }
  return true;
}

async function retag(): Promise<boolean> {
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ寄せ、npm に見えない版があればそこで止める
  for (const dir of await packages()) {
    const { name, version } = await manifest(dir);
    const moved = tagsToMove(await distTags(name), version);
    // 出した直後の版には、npm に見えるまで dist-tag を付けられないことがある
    const missing = moved.length > 0 ? await waitForRegistry([dir]) : [];
    if (missing.length > 0) {
      annotate(`${name}@${version} が npm に見えないので、${moved.join('・')} を寄せられない`);
      return false;
    }
    // oxlint-disable-next-line no-restricted-syntax -- 同じパッケージの dist-tag を、順に書き換える
    for (const tag of moved) {
      console.log(`${name}: ${tag} を ${version} に寄せる`);
      // Trusted Publishing では、信頼の設定で「npm dist-tag を許可」にしておく（npm 11.21.0 以上）
      await Bun.$`npx --yes ${NPM} dist-tag add ${`${name}@${version}`} ${tag}`;
    }
  }
  return true;
}

async function createRelease(): Promise<boolean> {
  const { version } = await manifest('.');
  const tag = `v${version}`;
  // 全部のパッケージが npm に出ていなければ、タグもリリースも作らない。
  // 黙って成功にすると、タグとリリースが無いまま気づかない。直ったら Release を手で起動し直す
  const missing = await waitForRegistry(await packages());
  if (missing.length > 0) {
    annotate(
      `${missing.join(' ')} が npm に見えないので、${tag} のリリースは作らない（npm に出たら Release を手で起動し直す）`,
    );
    return false;
  }
  const view = await Bun.$`gh release view ${tag}`.quiet().nothrow();
  if (view.exitCode === 0) {
    console.log(`${tag} のリリースはもうある`);
    return true;
  }
  // プレリリース（-alpha / -beta / -rc）と、一般公開（0.1.0）までの 0.0.x は GitHub でもプレリリースにする
  const flags = version.includes('-') || version.startsWith('0.0.') ? ['--prerelease'] : [];
  // ノートはすぐ下の版からの差分にする（0.1.0-alpha.3 のあとに出した 0.0.3 なら 0.0.2 から）
  const prev = previousOf(await publishedVersions(), version);
  const since = prev === undefined ? [] : ['--notes-start-tag', `v${prev}`];
  // タグを打つ commit（release.yml が CI の通った commit を RELEASE_SHA で渡す）
  const releaseSha = process.env['RELEASE_SHA'] ?? '';
  const sha = releaseSha === '' ? (process.env['GITHUB_SHA'] ?? '') : releaseSha;
  await Bun.$`gh release create ${tag} --target ${sha} --title ${tag} --generate-notes ${since} ${flags}`;
  return true;
}

const USAGE =
  '使い方: bun scripts/release/release.ts version <patch|minor|major|alpha|beta|rc|x.y.z[-beta.N]> | check | step <前の版> | plan | approved | pack | publish | retag | release';

const commands: Record<string, ((arg: string | undefined) => Promise<boolean>) | undefined> = {
  check,
  step,
  'step-main': stepMain,
  plan,
  approved,
  pack: packAll,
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
