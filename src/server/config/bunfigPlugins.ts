import { isAbsolute, join, resolve } from 'node:path';

import { fieldsOf, itemsOf } from '../../shared/model/lists';
import { Path } from '../../shared/model/names';
import { readToml } from '../../shared/model/readToml';

const Bunfig = fieldsOf({
  serve: fieldsOf({ static: fieldsOf({ plugins: itemsOf(Path) }) }),
});

/** `[serve.static] plugins` from `<root>/bunfig.toml`, resolved against the project. */
export async function bunfigPlugins(root: string): Promise<string[]> {
  const file = Bun.file(join(root, 'bunfig.toml'));
  if (!(await file.exists())) return [];
  const bunfig = readToml(Bunfig, await file.text());
  return Promise.all(
    (bunfig?.serve?.static?.plugins ?? []).map((spec) =>
      spec.startsWith('.') || isAbsolute(spec)
        ? Promise.resolve(resolve(root, spec))
        : Bun.resolve(spec, root),
    ),
  );
}
