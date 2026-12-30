/**
 * Prints the source of `$app/env/public` for ./publicEnv.ts: `bun readEnv.ts <src/env.ts> <root>`.
 * The values are checked with SvelteKit's own `validate`, and written with its `devalue`, so a
 * variable can be a number, a URL or a Date.
 */
import { join } from 'node:path';

import { isRecord } from '../../../shared/guards';
import { projectEnv } from '../env';

const importFrom = async (spec: string, from: string): Promise<Record<string, unknown>> => {
  const mod: unknown = await import(await Bun.resolve(spec, from));
  return isRecord(mod) ? mod : {};
};

function call(mod: Record<string, unknown>, name: string, args: unknown[]): unknown {
  const fn = mod[name];
  if (typeof fn !== 'function') throw new Error(`@sveltejs/kit has no ${name}()`);
  return Reflect.apply(fn, undefined, args);
}

/** The module: one `export const` per variable declared with `public: true`. */
export async function publicEnvModule(file: string, root: string): Promise<string> {
  // `src/env.ts` may ask whether it runs in a build
  Bun.plugin({
    name: 'soroe:sveltekit-env',
    setup(build) {
      build.module('$app/env', () => ({
        exports: { browser: false, dev: true, building: false, version: '' },
        loader: 'object',
      }));
    },
  });
  const mod: unknown = await import(file);
  const variables = isRecord(mod) ? mod['variables'] : undefined;
  if (!isRecord(variables)) throw new Error('it does not export `variables`');
  const kit = await Bun.resolve('@sveltejs/kit/package.json', root);
  const [checks, devalue] = await Promise.all([
    importFrom('@sveltejs/kit/internal/env', root),
    importFrom('devalue', join(kit, '..')),
  ]);
  const env = projectEnv(root);
  const issues: Record<string, unknown> = {};
  const lines = Object.entries(variables)
    .filter(([, config]) => isRecord(config) && config['public'] === true)
    .map(([name]) => {
      const value = call(checks, 'validate', [variables, env[name], name, issues]);
      return `export const ${name} = ${String(call(devalue, 'uneval', [value]))};`;
    });
  call(checks, 'handle_issues', [issues]);
  return lines.join('\n');
}

const [file, root = ''] = process.argv.slice(2);
if (import.meta.main && file !== undefined)
  process.stdout.write(`\n${JSON.stringify(await publicEnvModule(file, root))}\n`);
