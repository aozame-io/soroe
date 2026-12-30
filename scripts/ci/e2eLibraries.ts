/**
 * E2E のブラウザーが要る OS のライブラリを、CI のランナー（Ubuntu）に入れる。
 * usage: bun scripts/ci/e2eLibraries.ts <chromium|webkit|firefox> <.deb を取っておくフォルダー>
 *
 * Ubuntu のサーバーは遅いことがあり、WebKit の 220MB を毎回取りに行くと、ときどき時間切れで落ちる。
 * 1 度取ってきた .deb をフォルダーに残し（.github/actions/e2e-browser がキャッシュする）、次からは
 * **ネットワークにつながずに** それを入れる。入らなければ（ランナーに新しい版が入ったときなど）、
 * フォルダーを空にして、Playwright の手順（apt-get update から）で入れ直す。
 */
import { chmod, mkdir, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [browser, folder] = process.argv.slice(2);
if (browser === undefined || folder === undefined)
  throw new Error('usage: bun scripts/ci/e2eLibraries.ts <browser> <folder>');

const debs = resolve(folder);
/** 全部そろって入った印。途中で切られたときの、足りない .deb だけを入れて済ませない */
const complete = join(debs, 'complete');

async function fromFolder(): Promise<boolean> {
  if (!(await Bun.file(complete).exists())) return false;
  const files = await Array.fromAsync(new Bun.Glob('*.deb').scan({ cwd: debs, absolute: true }));
  // 何も足さなくてよかったランナーでは、印だけがある
  if (files.length === 0) return true;
  // 取りに行く先を 1 つも教えないので、足りないものがあればつなぎに行かずに落ちる。
  // （--no-download は、手元の .deb を渡しても落ちるので使えない）
  const offline = ['Dir::Etc::sourcelist=/dev/null', 'Dir::Etc::sourceparts=/dev/null'];
  const options = offline.flatMap((option) => ['-o', option]);
  const { exitCode } =
    await Bun.$`sudo apt-get install -y --no-install-recommends ${options} ${files}`.nothrow();
  console.log(
    exitCode === 0
      ? `キャッシュの ${String(files.length)} 個から入れた（ネットワークなし）`
      : '::warning::OS のライブラリをキャッシュから入れられなかったので、取りに行く',
  );
  return exitCode === 0;
}

async function fromUbuntu(): Promise<void> {
  console.log('Ubuntu のサーバーから取ってくる');
  if (await Bun.file(complete).exists()) await Bun.$`sudo rm -rf ${debs}`;
  await mkdir(join(debs, 'partial'), { recursive: true });
  // 止まった接続は切ってつなぎ直す。やり直しのとき、前の apt がまだ動いていたら終わるのを待つ
  const config = [
    `Dir::Cache::archives "${debs}";`,
    'Acquire::Retries "3";',
    'Acquire::http::Timeout "20";',
    'DPkg::Lock::Timeout "60";',
  ].join('\n');
  await Bun.$`sudo tee /etc/apt/apt.conf.d/99e2e < ${new Response(`${config}\n`)}`.quiet();
  await Bun.$`bunx --bun playwright install-deps ${browser}`;
  // root のものはキャッシュに入れられない。空の partial とロックは要らない
  await Bun.$`sudo chown -R ${process.getuid?.() ?? 0} ${debs}`;
  await rm(join(debs, 'partial'), { recursive: true, force: true });
  await rm(join(debs, 'lock'), { force: true });
  await chmod(debs, 0o755);
  await Bun.write(complete, '');
}

if (!(await fromFolder())) await fromUbuntu();
