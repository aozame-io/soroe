/**
 * Warns about a package of the project that is too old for Soroe. The package manager does not say so
 * for these: package.json names them in `peerDependenciesMeta` only, without a range. With a range, npm
 * looks up the packages they work with (Vite and Vitest among them) in every project that installs
 * Soroe, also in those that have none of them: 10 s instead of 6 s in one with React alone, without a
 * cache. pnpm and Bun still put them next to Soroe.
 */
import { log } from '../../shared/log';
import { fieldsOf } from '../../shared/model/lists';
import { Word } from '../../shared/model/names';
import { packageFile } from './packageJson';
import { packageDir } from './singleCopy';

/** The oldest versions that work. */
const OLDEST = {
  /** The mocks of ../frameworks/tanstack/mocks/start.ts stand for it. */
  '@tanstack/react-start': '1.167.16',
  /** The first with `isCommonAssetRequest`, which the MSW addon imports. */
  msw: '2.8.0',
} as const;

const Versioned = fieldsOf({ version: Word });

/** Says nothing when the project does not have the package. */
export function warnOldPackage(name: keyof typeof OLDEST, root: string): void {
  const dir = packageDir(name, root);
  const version = dir === undefined ? undefined : packageFile(Versioned, dir)?.version;
  if (version === undefined || Bun.semver.order(version, OLDEST[name]) >= 0) return;
  log.warn(`${name} ${version} is too old for Soroe: install ${OLDEST[name]} or newer`);
}
