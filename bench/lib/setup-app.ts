import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

// The app catalog from the repo's examples/apps/<fw> (+ shared) plus its bench files
// (fixtures/apps/<fw>: package.json + bun.lock with pinned Storybook, .storybook/, bench.json) in
// <work>/fixtures/apps/<fw>, installed at the pinned versions.
// usage: bun lib/setup-app.ts <work> <fw>   (apps.ts calls setupApp)
import { $ } from 'bun';

import { BENCH, REPO, linkSoroe } from './common';

/** Copies examples/apps/<fw> + shared/ + the bench files to <dir> (not installed). */
export function copyApp(dir: string, fw: string): void {
  const tpl = join(BENCH, 'fixtures/apps', fw);
  const examples = join(REPO, 'examples/apps');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(join(examples, fw), dir, { recursive: true, dereference: true });
  cpSync(tpl, dir, { recursive: true, dereference: true });
  cpSync(join(examples, 'shared'), join(dir, 'shared'), { recursive: true, dereference: true });
  // examples/apps/<fw> reaches shared/ one folder up (../shared); here it sits inside the app: drop one ../
  const files = [join(dir, 'soroe.config.ts')];
  for (const sub of ['src', '.soroe']) {
    if (!existsSync(join(dir, sub))) continue;
    for (const f of new Bun.Glob('**/*').scanSync({ cwd: join(dir, sub), dot: true }))
      files.push(join(dir, sub, f));
  }
  for (const f of files) {
    if (!existsSync(f) || !statSync(f).isFile()) continue;
    const text = readFileSync(f, 'utf8');
    const next = text.replaceAll(/(['"])\.\.\/((?:\.\.\/)*)shared\//gu, '$1$2shared/');
    if (next !== text) writeFileSync(f, next);
  }
  // Same features on both sides: where the Storybook config has the a11y addon, soroe gets its
  // own (@soroe/addon-a11y, a separate package since 0.0.1; examples/apps leave it out).
  const sbMain = join(dir, '.storybook/main.ts');
  const config = join(dir, 'soroe.config.ts');
  if (existsSync(sbMain) && readFileSync(sbMain, 'utf8').includes('@storybook/addon-a11y')) {
    const text = readFileSync(config, 'utf8');
    if (!text.includes('@soroe/addon-a11y'))
      writeFileSync(config, text.replace(/addons: \[/u, "addons: ['@soroe/addon-a11y', "));
  }
}

export async function setupApp(work: string, fw: string): Promise<string> {
  const tpl = join(BENCH, 'fixtures/apps', fw);
  const dir = join(work, 'fixtures/apps', fw);
  copyApp(dir, fw);
  rmSync(join(dir, 'bun.lock'), { force: true });
  if (existsSync(join(tpl, 'bun.lock'))) {
    cpSync(join(tpl, 'bun.lock'), join(dir, 'bun.lock'));
    await $`bun install --frozen-lockfile`.cwd(dir).quiet();
  } else {
    await $`bun install`.cwd(dir).quiet();
    cpSync(join(dir, 'bun.lock'), join(tpl, 'bun.lock'));
  }
  linkSoroe(dir, join(work, 'soroe'));
  mkdirSync(join(dir, 'public'), { recursive: true });
  cpSync(
    join(dir, 'node_modules/msw/lib/mockServiceWorker.js'),
    join(dir, 'public/mockServiceWorker.js'),
  );
  return dir;
}

if (import.meta.main) {
  const [work, fw] = process.argv.slice(2);
  if (!work || !fw) throw new Error('usage: setup-app.ts <work> <fw>');
  await setupApp(work, fw);
}
