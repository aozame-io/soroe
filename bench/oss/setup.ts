import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Clone the 4 OSS repos at pinned commits, patch, install, drop in the soroe configs and link
// soroe (WC_DIR, a checkout with `mise install` done). Also builds each Storybook once (SB_OUT).
// usage: [WC_DIR=<checkout>] [SKIP_SB=1] bun setup.ts [ark|rac|radix|swc ...]
// SKIP_SB=1 leaves out the Storybook builds and the comparison tools: enough for soroe builds (budget.ts).
import { REPO, env, run } from '../lib/common';
import { checkout, linkInto, overlay } from './checkout';

const HERE = import.meta.dir;
const WORK = env('WORK', '/tmp/wc-oss-work');
const WC_DIR = env('WC_DIR', REPO); // default: this checkout (with mise install done)
const SB_OUT = join(WORK, 'out');
const SKIP_SB = env('SKIP_SB', '') !== '';
/** The project's own Storybook build, for the comparisons. */
const storybook: typeof run = (...args) => {
  if (!SKIP_SB) run(...args);
};
mkdirSync(SB_OUT, { recursive: true });
process.chdir(WORK);

// test tools (pixel diff) + bun-plugin-tailwind for the Tailwind starter
mkdirSync('tools', { recursive: true });
mkdirSync('wcdeps', { recursive: true });
if (!SKIP_SB && !existsSync('tools/node_modules/pixelmatch'))
  run(['npm', 'i', '-s', 'pixelmatch@5', 'pngjs@7'], 'tools');
cpSync(join(HERE, 'wcdeps.package.json'), 'wcdeps/package.json');
cpSync(join(HERE, 'wcdeps.bun.lock'), 'wcdeps/bun.lock');
run(['bun', 'install', '--frozen-lockfile'], 'wcdeps');

const ALL = process.argv.slice(2);
const has = (name: string): boolean => ALL.length === 0 || ALL.includes(name);

if (has('ark')) {
  // Storybook 11.0.3 (React, Vue, Svelte)
  await checkout('ark', WORK);
  run(['bun', 'install', '--frozen-lockfile'], 'ark');
  for (const fw of ['react', 'vue', 'svelte']) {
    overlay(`ark-${fw}`, WORK, `ark/packages/${fw}`);
    linkInto(`ark/packages/${fw}`, WC_DIR);
    storybook(
      ['bunx', 'storybook', 'build', '-o', join(SB_OUT, `ark-${fw}-sb`)],
      `ark/packages/${fw}`,
    );
  }
}
if (has('rac')) {
  // React Aria Components starters, Storybook 9 (Vite + webpack)
  await checkout('rs', WORK);
  for (const s of ['tailwind', 'docs']) {
    run(['yarn', 'install', '--no-immutable'], `rs/starters/${s}`);
    storybook(
      ['yarn', 'build-storybook', '-o', join(SB_OUT, `rac-${s.replace('tailwind', 'tw')}-sb`)],
      `rs/starters/${s}`,
    );
  }
  overlay('rac-tw', WORK, 'rs/starters/tailwind');
  linkInto('rs/starters/tailwind', WC_DIR);
  overlay('rac-docs', WORK, 'rs/starters/docs');
  linkInto('rs/starters/docs', WC_DIR);
}
if (has('radix')) {
  // Radix Primitives, Storybook 9 (Vite)
  await checkout('radix', WORK);
  run(['pnpm', 'install', '--frozen-lockfile'], 'radix');
  overlay('radix', WORK, 'radix/apps/storybook');
  linkInto('radix/apps/storybook', WC_DIR);
  storybook(
    ['pnpm', 'exec', 'storybook', 'build', '-o', join(SB_OUT, 'radix-sb')],
    'radix/apps/storybook',
  );
}
if (has('swc')) {
  // Spectrum Web Components gen2 (Lit), Storybook 11 (patched by the project)
  await checkout('swc', WORK);
  run(['yarn', 'install'], 'swc', { CHROMEDRIVER_SKIP_DOWNLOAD: 'true' }); // chromedriver host is not always reachable
  const pkg = 'swc/gen2/packages/swc';
  run(['yarn', 'generate:contributor-docs'], pkg);
  run(['yarn', 'analyze'], pkg);
  storybook(['yarn', 'exec', 'storybook', 'build', '-o', join(SB_OUT, 'swc-sb')], pkg, {
    NODE_ENV: 'production',
  });
  // The project serves its test coverage report as a static folder; without a test run there is none
  mkdirSync(join(pkg, 'coverage'), { recursive: true });
  overlay('swc', WORK, pkg);
  linkInto(pkg, WC_DIR);
}
console.log(`ok: ${WORK}`);
