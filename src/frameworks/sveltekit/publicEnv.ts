/**
 * `$app/env/public` of SvelteKit 3: the variables that `src/env.ts` declares as `public`, checked
 * with their `schema`. The file is read by another process (./readEnv.ts), because Bun's dev server
 * needs an answer without waiting and a changed file has to be read again.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインは同期で答える
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { ownPath } from '../../ownPaths';

/** The module's source: one `export const` per public variable (empty without `src/env.ts`). */
export function explicitEnvModule(root: string, src: string): string {
  const file = ['env.js', 'env.ts', 'env/index.js', 'env/index.ts']
    .map((name) => join(src, name))
    .find((path) => existsSync(path));
  if (file === undefined) return '';
  const script = ownPath('#internal/frameworks/sveltekit/readEnv');
  const result = Bun.spawnSync([process.execPath, script, file, root], {
    cwd: root,
    env: { ...process.env, BUN_BE_BUN: '1' },
    stderr: 'pipe',
  });
  if (!result.success)
    throw new Error(`sveltekit: cannot read ${file}: ${result.stderr.toString().trim()}`);
  // The file may print on its own: the last line is ours
  const code: unknown = JSON.parse(result.stdout.toString().trimEnd().split('\n').at(-1) ?? '""');
  return String(code);
}
