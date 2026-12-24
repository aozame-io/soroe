/**
 * Formats, lints and tests the Rust code of the repository. Without any Rust file it does nothing,
 * and installs nothing; the first `.rs` or `Cargo.toml` turns every check on.
 *
 * usage: bun scripts/rust.ts <fmt | fmt:check | lint | test>
 */
import { dirname } from 'node:path';

/**
 * What clippy stops besides its defaults. Given here and not in each Cargo.toml (`[lints]`), so that
 * a new crate cannot leave it out.
 */
const LINTS = [
  // 警告も 1 件で落とす（bun lint・stylelint と同じ）
  'warnings',
  // 既定より細かい検査。合わない所は、理由を書いて外す
  'clippy::pedantic',
  // `unsafe` には、なぜ安全かを `// SAFETY:` で書く
  'clippy::undocumented_unsafe_blocks',
  // 外すときは `#[allow]` ではなく `#[expect(…, reason = "…")]`。理由が要り、効かなくなった `expect` は警告になる
  'clippy::allow_attributes',
  'clippy::allow_attributes_without_reason',
];

/** `Cargo.lock` has to be committed and up to date, as bun.lock in CI. */
const EVERYTHING = ['--workspace', '--all-features', '--locked'];

function fail(message: string): never {
  console.error(`rust: ${message}`);
  process.exit(1);
}

async function run(command: readonly string[]): Promise<void> {
  const code = await Bun.spawn([...command], { stdio: ['ignore', 'inherit', 'inherit'] }).exited;
  if (code !== 0) process.exit(code);
}

/** The files of the repository, also those not yet added to git, without what .gitignore names. */
async function rustFiles(): Promise<string[]> {
  const list =
    await Bun.$`git ls-files -z --cached --others --exclude-standard -- '*.rs' 'Cargo.toml' '**/Cargo.toml'`.text();
  // (a file that was deleted but not yet committed is still in the list)
  const files = list.split('\0').filter((file) => file !== '');
  const there = await Promise.all(files.map((file) => Bun.file(file).exists()));
  return files.filter((_, index) => there[index] === true);
}

/** True when a Cargo.toml is beside the file or above it. */
function inCrate(file: string, manifests: ReadonlySet<string>): boolean {
  for (let folder = dirname(file); ; folder = dirname(folder)) {
    if (manifests.has(folder)) return true;
    if (folder === '.') return false;
  }
}

/** The manifests to give to cargo: one for each workspace, however many crates it has. */
async function workspaces(manifests: readonly string[]): Promise<string[]> {
  const roots = await Promise.all(
    manifests.map(async (manifest) => {
      const found =
        await Bun.$`cargo locate-project --workspace --message-format plain --manifest-path ${manifest}`.text();
      return found.trim();
    }),
  );
  return [...new Set(roots)].toSorted();
}

const task = process.argv[2] ?? '';
if (!['fmt', 'fmt:check', 'lint', 'test'].includes(task)) {
  fail('usage: bun scripts/rust.ts <fmt | fmt:check | lint | test>');
}

const files = await rustFiles();
if (files.length === 0) process.exit(0);

const sources = files.filter((file) => file.endsWith('.rs'));
const manifests = files.filter((file) => !file.endsWith('.rs'));
const crates = new Set(manifests.map((manifest) => dirname(manifest)));
// cargo が読まないファイルは、検査も試験も黙って抜ける
const outside = sources.filter((file) => !inCrate(file, crates));
if (outside.length > 0) fail(`Cargo.toml の無い所に .rs があります: ${outside.join(', ')}`);

if (Bun.which('rustup') === null) {
  fail('rustup が要ります（https://rustup.rs）。版と道具は rust-toolchain.toml から入ります');
}
await run(['rustup', 'toolchain', 'install']);

if (task === 'fmt' || task === 'fmt:check') {
  // `cargo fmt` は mod で辿れるファイルしか見ないので、一覧を渡す
  const check = task === 'fmt:check' ? ['--check'] : [];
  if (sources.length > 0) await run(['rustfmt', ...check, ...sources]);
} else {
  for (const manifest of await workspaces(manifests)) {
    const where = ['--manifest-path', manifest, ...EVERYTHING];
    const command =
      task === 'lint'
        ? ['clippy', ...where, '--all-targets', '--', ...LINTS.flatMap((name) => ['-D', name])]
        : ['test', ...where];
    // oxlint-disable-next-line no-await-in-loop -- 順に: cargo は 1 つで全部のコアを使う
    await run(['cargo', ...command]);
  }
}
