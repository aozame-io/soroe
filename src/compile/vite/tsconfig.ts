/** Aliases from tsconfig `paths`, where Bun does not see them. */
// oxlint-disable node/no-sync -- 起動のときに 1 回だけ読む
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { isRecord, stringArray, stringOr } from '../../shared/guards';
import type { Alias } from './types';

const record = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

type Tsconfig = { folder: string; settings: Record<string, unknown> };

function readTsconfig(file: string): Tsconfig[] {
  if (!existsSync(file)) return [];
  const folder = dirname(file);
  const settings = record(Bun.JSONC.parse(readFileSync(file, 'utf8')));
  const references = Array.isArray(settings['references']) ? settings['references'] : [];
  return [
    { folder, settings },
    ...references.flatMap((r: unknown) => {
      const path = resolve(folder, stringOr(record(r)['path'], '.'));
      return readTsconfig(path.endsWith('.json') ? path : join(path, 'tsconfig.json'));
    }),
  ];
}

/**
 * `paths` of the tsconfigs that tsconfig.json refers to, for `resolve.tsconfigPaths` of Vite 8. Bun
 * reads those of tsconfig.json itself, while Vite's templates have them in tsconfig.app.json.
 */
export function tsconfigAliases(resolved: Record<string, unknown>, root: string): Alias[] {
  if (record(resolved['resolve'])['tsconfigPaths'] !== true) return [];
  return readTsconfig(join(root, 'tsconfig.json')).flatMap(({ folder, settings }) => {
    const options = record(settings['compilerOptions']);
    const base = resolve(folder, stringOr(options['baseUrl'], '.'));
    return Object.entries(record(options['paths'])).flatMap(([key, targets]): Alias[] => {
      const target = stringArray(targets)?.[0];
      if (target === undefined) return [];
      const replacement = resolve(base, target.replace(/\/\*$/u, ''));
      const find = key.endsWith('/*')
        ? key.slice(0, -2)
        : new RegExp(`^${RegExp.escape(key)}$`, 'u');
      return [{ find, replacement }];
    });
  });
}
