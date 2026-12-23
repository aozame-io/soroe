import { isAbsolute, join, resolve } from 'node:path';

import { isRecord, stringArray } from '../guards';

/** `[serve.static] plugins` from `<root>/bunfig.toml`, resolved against the project. */
export async function bunfigPlugins(root: string): Promise<string[]> {
  const file = Bun.file(join(root, 'bunfig.toml'));
  if (!(await file.exists())) return [];
  const toml: unknown = Bun.TOML.parse(await file.text());
  const serve = isRecord(toml) ? toml['serve'] : undefined;
  const statics = isRecord(serve) ? serve['static'] : undefined;
  const specs = isRecord(statics) ? stringArray(statics['plugins']) : undefined;
  return Promise.all(
    (specs ?? []).map((spec) =>
      spec.startsWith('.') || isAbsolute(spec)
        ? Promise.resolve(resolve(root, spec))
        : Bun.resolve(spec, root),
    ),
  );
}
