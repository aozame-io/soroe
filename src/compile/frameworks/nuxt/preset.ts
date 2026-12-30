/** The Nuxt framework as an addon preset (`framework` of the config, set by `nuxt()`). */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import type { StaticDirEntry } from '../../../server/config/staticDirs';
import { hasNuxt, nuxtProject } from './project';

/** `public/` of the project and its layers is served at the root, after the project's `staticDirs`. */
export function staticDirs(
  values: StaticDirEntry[],
  options: { configDir: string },
): StaticDirEntry[] {
  const root = resolve(options.configDir, '..');
  if (!hasNuxt(root)) return values;
  return [
    ...values,
    ...nuxtProject(root)
      // oxlint-disable-next-line node/no-sync -- 設定を読む間の 1 回だけ
      .publicDirs.filter((dir) => existsSync(dir))
      .map((from) => ({ from, to: '/' })),
  ];
}
