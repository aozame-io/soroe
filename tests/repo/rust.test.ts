/**
 * scripts/rust.ts: silent without Rust, and with it every file and every workspace gets its checks.
 * `rustup`, `rustfmt` and `cargo` are stand-ins that write down how they were called, so that the
 * test needs no Rust toolchain.
 */
import { afterEach, expect, test } from 'bun:test';
import { chmod, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const SCRIPT = join(import.meta.dir, '../../scripts/rust.ts');
const made: string[] = [];

afterEach(async () => {
  await Promise.all(made.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
});

/** A git repository with these files, none of them added yet. */
async function repository(files: Readonly<Record<string, string>>): Promise<string> {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-rust-')));
  made.push(root);
  await Bun.$`git init -q`.cwd(root);
  await Promise.all(Object.entries(files).map(([file, text]) => Bun.write(join(root, file), text)));
  // `cargo locate-project` answers with the Cargo.toml at the top, as for the crates of one workspace
  const answer = `[ "$1" = locate-project ] && echo "${root}/Cargo.toml" && exit 0`;
  const stub = (name: string): string =>
    `#!/bin/sh\n${answer}\necho "${name} $*" >> "${root}/.git/calls"\n[ "$FAILS" != "${name} $1" ]\n`;
  await Promise.all(
    ['rustup', 'rustfmt', 'cargo'].map(async (name) => {
      const path = join(root, '.git/stubs', name);
      await Bun.write(path, stub(name));
      await chmod(path, 0o755);
    }),
  );
  return root;
}

type Result = { code: number; stderr: string; calls: string[] };

async function rust(root: string, task: string, fails = ''): Promise<Result> {
  const ran = Bun.spawn([process.execPath, SCRIPT, task], {
    cwd: root,
    env: {
      ...process.env,
      FAILS: fails,
      PATH: `${join(root, '.git/stubs')}${delimiter}${process.env['PATH'] ?? ''}`,
    },
    stdout: 'ignore',
    stderr: 'pipe',
  });
  const stderr = await new Response(ran.stderr).text();
  const code = await ran.exited;
  const log = Bun.file(join(root, '.git/calls'));
  const text = (await log.exists()) ? await log.text() : '';
  const calls = text.split('\n').filter((line) => line !== '');
  return { code, stderr, calls };
}

const CRATES = {
  'Cargo.toml': '[workspace]\nmembers = ["crates/*"]\n',
  'crates/a/Cargo.toml': '[package]\nname = "a"\n',
  'crates/a/src/lib.rs': '',
  'crates/a/src/unused.rs': '',
};

test.each(['fmt', 'fmt:check', 'lint', 'test'])(
  '%s calls no Rust tool when there is no Rust',
  async (task) => {
    const root = await repository({ 'src/a.ts': '' });
    expect(await rust(root, task)).toEqual({ code: 0, stderr: '', calls: [] });
  },
);

test('the format is checked in every file, also one that no module names', async () => {
  const { code, calls } = await rust(await repository(CRATES), 'fmt:check');
  expect(code).toBe(0);
  expect(calls).toEqual([
    'rustup toolchain install',
    'rustfmt --check crates/a/src/lib.rs crates/a/src/unused.rs',
  ]);
});

test('a workspace is linted once, with warnings as errors, and tested once', async () => {
  const root = await repository(CRATES);
  await rust(root, 'lint');
  const { calls } = await rust(root, 'test');
  const cargo = calls.filter((call) => call.startsWith('cargo '));
  expect(cargo).toHaveLength(2);
  expect(cargo[0]).toStartWith(`cargo clippy --manifest-path ${root}/Cargo.toml --workspace`);
  expect(cargo[0]).toContain('--all-targets -- -D warnings ');
  expect(cargo[1]).toBe(
    `cargo test --manifest-path ${root}/Cargo.toml --workspace --all-features --locked`,
  );
});

test.each([
  ['fmt:check', 'rustfmt --check'],
  ['lint', 'cargo clippy'],
  ['test', 'cargo test'],
])('%s fails when its tool does', async (task, fails) => {
  const { code } = await rust(await repository(CRATES), task, fails);
  expect(code).toBe(1);
});

test('a .rs file outside every crate is an error, as cargo would never read it', async () => {
  const root = await repository({ ...CRATES, 'Cargo.toml': '', 'tools/x.rs': '' });
  await rm(join(root, 'Cargo.toml'));
  const { code, stderr, calls } = await rust(root, 'lint');
  expect(code).toBe(1);
  expect(stderr).toContain('tools/x.rs');
  expect(calls).toEqual([]);
});
