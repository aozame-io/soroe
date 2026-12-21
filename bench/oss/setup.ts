import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Clone the 4 OSS repos at pinned commits, patch, install, drop in the soroe configs and link
// soroe (WC_DIR, a checkout with `mise install` done). Also builds each Storybook once (SB_OUT).
// usage: [WC_DIR=<checkout>] bun setup.ts [ark|rac|radix|swc ...]
import { $ } from 'bun';

import { REPO, env, forceLink, linkSoroe, run } from '../lib/common';

const HERE = import.meta.dir;
const WORK = env('WORK', '/tmp/wc-oss-work');
const WC_DIR = env('WC_DIR', REPO); // default: this checkout (with mise install done)
const SB_OUT = join(WORK, 'out');
mkdirSync(SB_OUT, { recursive: true });
process.chdir(WORK);

async function clone(dir: string, url: string, sha: string, sparse: string[] = []): Promise<void> {
  if (!existsSync(dir)) {
    await $`git clone --filter=blob:none --no-checkout ${url} ${dir}`;
    if (sparse.length > 0) await $`git -C ${dir} sparse-checkout set ${sparse}`;
  }
  await $`git -C ${dir} fetch -q origin ${sha}`;
  await $`git -C ${dir} checkout -q --force ${sha}`;
}

function overlay(name: string, dir: string): void {
  cpSync(join(HERE, 'overlays', name), dir, { recursive: true });
  const bunfig = join(dir, 'bunfig.toml');
  if (existsSync(bunfig))
    writeFileSync(bunfig, readFileSync(bunfig, 'utf8').replaceAll('@@WORK@@', WORK));
}

/**
 * node_modules/soroe + @soroe/* -> WC_DIR. The a11y addon is copied, so it gets the
 * project's own axe-core when its range allows, like a real install would.
 */
function linkWc(dir: string): void {
  linkSoroe(dir, WC_DIR);
  const a11y = join(dir, 'node_modules/@soroe/addon-a11y');
  rmSync(a11y, { recursive: true, force: true });
  cpSync(join(WC_DIR, 'packages/addon-a11y'), a11y, { recursive: true });
  const probe = Bun.spawnSync(
    ['bun', '-e', `Bun.resolveSync('axe-core', ${JSON.stringify(a11y)})`],
    { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] },
  );
  if (probe.exitCode !== 0) {
    mkdirSync(join(a11y, 'node_modules'), { recursive: true });
    forceLink(join(WC_DIR, 'node_modules/axe-core'), join(a11y, 'node_modules/axe-core'));
  }
}

// test tools (pixel diff) + bun-plugin-tailwind for the Tailwind starter
mkdirSync('tools', { recursive: true });
mkdirSync('wcdeps', { recursive: true });
if (!existsSync('tools/node_modules/pixelmatch'))
  run(['npm', 'i', '-s', 'pixelmatch@5', 'pngjs@7'], 'tools');
cpSync(join(HERE, 'wcdeps.package.json'), 'wcdeps/package.json');
cpSync(join(HERE, 'wcdeps.bun.lock'), 'wcdeps/bun.lock');
run(['bun', 'install', '--frozen-lockfile'], 'wcdeps');

const ALL = process.argv.slice(2);
const has = (name: string): boolean => ALL.length === 0 || ALL.includes(name);

if (has('ark')) {
  // Storybook 11.0.3 (React, Vue, Svelte)
  await clone(
    'ark',
    'https://github.com/chakra-ui/ark',
    'ac93b5962b303a437766f231c315b064913d5af7',
  );
  await $`git -C ark apply ${join(HERE, 'patches/ark.patch')}`; // Linux: a CSS module import with the wrong case
  run(['bun', 'install', '--frozen-lockfile'], 'ark');
  for (const fw of ['react', 'vue', 'svelte']) {
    overlay(`ark-${fw}`, `ark/packages/${fw}`);
    linkWc(`ark/packages/${fw}`);
    run(['bunx', 'storybook', 'build', '-o', join(SB_OUT, `ark-${fw}-sb`)], `ark/packages/${fw}`);
  }
}
if (has('rac')) {
  // React Aria Components starters, Storybook 9 (Vite + webpack)
  await clone(
    'rs',
    'https://github.com/adobe/react-spectrum',
    '8681744bb18261b58bbbd6293594f33b4084ff39',
    ['starters/tailwind', 'starters/docs', '.yarn'],
  );
  await $`git -C rs apply ${join(HERE, 'patches/rac.patch')}`; // lock's react-aria-components 1.14 lacks subpath exports: SB fails too
  for (const s of ['tailwind', 'docs']) {
    run(['yarn', 'install', '--no-immutable'], `rs/starters/${s}`);
    run(
      ['yarn', 'build-storybook', '-o', join(SB_OUT, `rac-${s.replace('tailwind', 'tw')}-sb`)],
      `rs/starters/${s}`,
    );
  }
  overlay('rac-tw', 'rs/starters/tailwind');
  linkWc('rs/starters/tailwind');
  overlay('rac-docs', 'rs/starters/docs');
  linkWc('rs/starters/docs');
}
if (has('radix')) {
  // Radix Primitives, Storybook 9 (Vite)
  await clone(
    'radix',
    'https://github.com/radix-ui/primitives',
    '72b4895e768dd6d54ba7e737413b0e48baad43a3',
  );
  await $`git -C radix apply ${join(HERE, 'patches/radix.patch')}`; // a stray `,` line Bun's CSS parser rejects
  run(['pnpm', 'install', '--frozen-lockfile'], 'radix');
  overlay('radix', 'radix/apps/storybook');
  linkWc('radix/apps/storybook');
  run(
    ['pnpm', 'exec', 'storybook', 'build', '-o', join(SB_OUT, 'radix-sb')],
    'radix/apps/storybook',
  );
}
if (has('swc')) {
  // Spectrum Web Components gen2 (Lit), Storybook 11 (patched by the project)
  await clone(
    'swc',
    'https://github.com/adobe/spectrum-web-components',
    '60b3c22158f815825bfcf17b039b6bae8fc22b47',
  );
  run(['yarn', 'install'], 'swc', { CHROMEDRIVER_SKIP_DOWNLOAD: 'true' }); // chromedriver host is not always reachable
  const pkg = 'swc/gen2/packages/swc';
  run(['yarn', 'generate:contributor-docs'], pkg);
  run(['yarn', 'analyze'], pkg);
  run(['yarn', 'exec', 'storybook', 'build', '-o', join(SB_OUT, 'swc-sb')], pkg, {
    NODE_ENV: 'production',
  });
  overlay('swc', pkg);
  linkWc(pkg);
}
console.log(`ok: ${WORK}`);
