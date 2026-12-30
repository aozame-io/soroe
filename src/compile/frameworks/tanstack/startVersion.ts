/**
 * Warns about a TanStack Start that is too old. The package manager does not: package.json names
 * `@tanstack/react-start` in `peerDependenciesMeta` only, without a range. With a range, npm looks up
 * Start's own packages (Vite and Vitest among them) in every project that installs Soroe, also in
 * those without Start: 12 s instead of 8 s in one with MSW 2 and no Vite, without a cache. pnpm and Bun still put Start next to Soroe.
 */
import { log } from '../../../shared/log';
import { fieldsOf } from '../../../shared/model/lists';
import { Word } from '../../../shared/model/names';
import { packageFile } from '../../bundler/packageJson';
import { packageDir } from '../../bundler/singleCopy';

const START = '@tanstack/react-start';
/** The oldest version that the mocks of ./mocks/start.ts stand for. */
const OLDEST = '1.167.16';

const Versioned = fieldsOf({ version: Word });

/** Start may be missing: a project can have TanStack Router alone. */
export function warnOldStart(root: string): void {
  const dir = packageDir(START, root);
  const version = dir === undefined ? undefined : packageFile(Versioned, dir)?.version;
  if (version === undefined || Bun.semver.order(version, OLDEST) >= 0) return;
  log.warn(`${START} ${version} is too old for Soroe: install ${OLDEST} or newer`);
}
