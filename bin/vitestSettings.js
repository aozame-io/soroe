// @ts-check
/** Node で動く Vitest のために、bun を起こしてカタログの設定（src/vitest.ts）を聞く。Node で動く素の JS で書く。 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { locateBun } from './locateBun.js';

export const reader = new URL('../src/vitest.ts', import.meta.url);
const MARK = '\n__SOROE_SETTINGS__';

/**
 * @param {string} root
 * @param {import('../src/vitest.ts').SoroeTestOptions} options
 * @returns {import('../src/vitest.ts').VitestSettings}
 */
export function askBun(root, options) {
  const { path } = locateBun();
  const result = spawnSync(path, [fileURLToPath(reader), JSON.stringify({ root, options })], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 1024 ** 3,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const at = result.stdout.lastIndexOf(MARK);
  if (result.status !== 0 || at === -1)
    throw new Error(`soroe: cannot read the catalog's config\n${result.stderr}`);
  // What the config is warned about: Vitest on Bun prints it too
  process.stderr.write(result.stderr);
  /** @type {import('../src/vitest.ts').VitestSettings} */
  // oxlint-disable-next-line typescript/no-unsafe-assignment -- src/vitest.ts が書いた JSON
  const settings = JSON.parse(result.stdout.slice(at + MARK.length));
  return settings;
}
