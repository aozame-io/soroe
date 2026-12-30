/** The SvelteKit framework as an addon preset (`framework` of the config, set by `sveltekit()`). */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import type { StaticDirEntry } from '../../../server/config/staticDirs';
import { ownPath } from '../../../shared/ownPaths';
import { kitConfig } from './kitConfig';

export const previewAnnotations = [ownPath('#internal/compile/frameworks/sveltekit/preview')];

/** SvelteKit's `static/` folder (`kit.files.assets`) is served at the root, after the project's `staticDirs`. */
export function staticDirs(
  values: StaticDirEntry[],
  options: { configDir: string },
): StaticDirEntry[] {
  const { assets } = kitConfig(resolve(options.configDir, '..'));
  // oxlint-disable-next-line node/no-sync -- 設定を読む間の 1 回だけ
  return existsSync(assets) ? [...values, { from: assets, to: '/' }] : values;
}
