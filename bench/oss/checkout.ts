// Gets the pinned OSS repositories and puts the soroe config of overlays/ into them.
// Used by setup.ts here and by scripts/site/siteCatalogs.ts (the catalogs in the site's gallery).
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import { $ } from 'bun';

import { forceLink, linkSoroe } from '../lib/common';
import { SOURCES, type Source, type SourceName } from './sources';

const HERE = import.meta.dir;

/** The pinned commit of a repository at <work>/<name>, patched. */
export async function checkout(name: SourceName, work: string): Promise<string> {
  const { url, sha, sparse = [], patch, lock }: Source = SOURCES[name];
  const dir = join(work, name);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    await $`git init -q ${dir}`;
    await $`git -C ${dir} remote add origin ${url}`;
    if (sparse.length > 0) await $`git -C ${dir} sparse-checkout set ${sparse}`;
  }
  await $`git -C ${dir} fetch -q --depth 1 --filter=blob:none origin ${sha}`;
  await $`git -C ${dir} checkout -q --force --detach ${sha}`;
  if (patch !== undefined) await $`git -C ${dir} apply ${join(HERE, 'patches', patch)}`;
  if (lock !== undefined) copyFileSync(join(HERE, 'locks', lock[0]), join(dir, lock[1]));
  return dir;
}

/** Copies overlays/<name> (soroe.config.ts, bunfig.toml, ...) into <dir>. */
export function overlay(name: string, work: string, dir: string): void {
  cpSync(join(HERE, 'overlays', name), dir, { recursive: true });
  const bunfig = join(dir, 'bunfig.toml');
  if (existsSync(bunfig))
    writeFileSync(bunfig, readFileSync(bunfig, 'utf8').replaceAll('@@WORK@@', work));
}

/**
 * node_modules/soroe + @soroe/* -> a soroe checkout. The a11y addon is copied, so it gets the
 * project's own axe-core when its range allows, like a real install would.
 */
export function linkInto(dir: string, soroe: string): void {
  linkSoroe(dir, soroe);
  const a11y = join(dir, 'node_modules/@soroe/addon-a11y');
  rmSync(a11y, { recursive: true, force: true });
  cpSync(join(soroe, 'packages/addon-a11y'), a11y, { recursive: true });
  const probe = Bun.spawnSync(
    [process.execPath, '-e', `Bun.resolveSync('axe-core', ${JSON.stringify(a11y)})`],
    { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] },
  );
  if (probe.exitCode !== 0) {
    mkdirSync(join(a11y, 'node_modules'), { recursive: true });
    forceLink(join(soroe, 'node_modules/axe-core'), join(a11y, 'node_modules/axe-core'));
  }
}
