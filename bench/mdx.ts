import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// MDX compile: @mdx-js/mdx (JS) vs Rust compilers (mdxjs-rs, satteri = @soroe/addon-mdx's default).
//   bun mdx.ts                   compare on this checkout (WC_REF=<commit>: that commit)
//   WC_DIR=~/soroe bun mdx.ts    use a local checkout for the build/dev part
//   RUNS=7 bun mdx.ts
// Steps: install the compilers (fixtures/mdx, frozen lockfile), build the mdxjs-rs napi addon
// (fixtures/mdx/napi, Cargo.lock pinned), check output parity, time compiles in-process
// (cold/warm, small/huge/200 pages), then time `soroe build` and dev start of the React
// example + 200 MDX pages with each compiler swapped in for '@mdx-js/mdx'.
// Output: $RESULTS/*.json + $RESULTS/MDX.md (default results/mdx-<label>/).
// Needs bun (BUN_VERSION), cargo (stable Rust; only for the mdxjs-rs addon), git, node + Playwright.
import { $ } from 'bun';

import {
  BENCH,
  env,
  label,
  requireBun,
  requirePlaywright,
  runTo,
  soroeCheckout,
} from './lib/common';

const WORK = (process.env['WORK'] = env('WORK', join(tmpdir(), 'wc-bench-mdx')));
process.env['RUNS'] = env('RUNS', '15');
const MDX_DEPS = (process.env['MDX_DEPS'] = join(WORK, 'mdx'));
requireBun();
mkdirSync(WORK, { recursive: true });

// 1. compilers
mkdirSync(MDX_DEPS, { recursive: true });
for (const f of ['package.json', 'bun.lock'])
  cpSync(join(BENCH, 'fixtures/mdx', f), join(MDX_DEPS, f));
await $`bun install --frozen-lockfile --silent`.cwd(MDX_DEPS);

// 2. mdxjs-rs napi addon (the crate has no npm package of its own)
const NAPI = join(WORK, 'napi');
rmSync(NAPI, { recursive: true, force: true });
cpSync(join(BENCH, 'fixtures/mdx/napi'), NAPI, { recursive: true });
// swc_common 12.0.1 from crates.io, checked against the checksum crates.io lists, then the one-line fix
const SWC_SHA = 'fd2adffdd9f42af6cfefa16b1aaa8a0984a21854637ef9d89332dd29420d4b23';
const res = await fetch('https://crates.io/api/v1/crates/swc_common/12.0.1/download');
if (!res.ok) throw new Error(`swc_common download: HTTP ${String(res.status)}`);
const crate = new Uint8Array(await res.arrayBuffer());
const sha = new Bun.CryptoHasher('sha256').update(crate).digest('hex');
if (sha !== SWC_SHA) throw new Error(`swc_common.crate: sha256 ${sha}, expected ${SWC_SHA}`);
writeFileSync(join(WORK, 'swc_common.crate'), crate);
const patch = join(NAPI, 'patches/swc_common');
mkdirSync(patch, { recursive: true });
await $`tar -xzf ${join(WORK, 'swc_common.crate')} -C ${patch} --strip-components=1`;
const priv = join(patch, 'src/private/mod.rs');
writeFileSync(
  priv,
  readFileSync(priv, 'utf8').replace('serde::__private as serde', 'serde::__private230 as serde'),
);
appendFileSync(
  join(NAPI, 'Cargo.toml'),
  '\n[patch.crates-io]\nswc_common = { path = "patches/swc_common" }\n',
);
const cargo = Bun.spawnSync(['cargo', 'build', '--release', '--locked', '-q'], {
  cwd: NAPI,
  stdio: ['inherit', 'inherit', 'pipe'],
});
writeFileSync(join(WORK, 'napi-build.log'), cargo.stderr);
if (cargo.exitCode !== 0) {
  process.stderr.write(cargo.stderr);
  process.exit(1);
}
for (const ext of ['so', 'dylib']) {
  const lib = join(NAPI, `target/release/libmdxrs_napi.${ext}`);
  if (existsSync(lib)) cpSync(lib, join(MDX_DEPS, 'mdxjs-rs.node'));
}

// 3. soroe checkout
const WC_DIR = (process.env['WC_DIR'] = await soroeCheckout(join(WORK, 'soroe')));
const LABEL = env('LABEL', await label(WC_DIR));
const RESULTS = (process.env['RESULTS'] = env('RESULTS', join(BENCH, 'results', `mdx-${LABEL}`)));
mkdirSync(RESULTS, { recursive: true });

runTo(join(RESULTS, 'parity.json'), ['bun', join(BENCH, 'lib/mdx/parity.ts')]);
for (const e of ['js', 'mdxjs-rs', 'satteri', 'rspress-mdx-rs']) {
  const out = join(RESULTS, `compile-${e}.json`);
  runTo(out, ['bun', join(BENCH, 'lib/mdx/compile.ts'), e]);
  console.log(`compile ${e}: ${readFileSync(out, 'utf8').trim()}`);
}
runTo(join(RESULTS, 'build.json'), ['bun', join(BENCH, 'lib/mdx/build.ts')]);
// Playwright: resolved from NODE_PATH (global install, see README) like the other suites.
await requirePlaywright(false);
runTo(join(RESULTS, 'verify.json'), [
  'node',
  join(BENCH, 'lib/mdx/verify.cjs'),
  join(WORK, 'wc-patched/examples/react-mdx200'),
  'js',
  'mdxjs-rs',
  'satteri',
]);
runTo(join(RESULTS, 'MDX.md'), ['bun', join(BENCH, 'lib/mdx/report.ts'), RESULTS]);
console.log(readFileSync(join(RESULTS, 'MDX.md'), 'utf8'));
