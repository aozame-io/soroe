/**
 * Soroe ships its sources, so an addon author's type check reads `@soroe/soroe/manager` and every
 * file it imports. The catalog's own screens are Preact components: their JSX would fail that check
 * in a project without a `jsx` setting, and Preact's types are not installed there. So no file
 * that the public modules import, types included, may be one of them.
 */
import { expect, test } from 'bun:test';
import { dirname, join, relative } from 'node:path';

import pkg from '../../package.json';

const ROOT = join(import.meta.dir, '../..');

/** The file a specifier written in `from` stands for, or itself when it is not one of our files. */
function fileOf(spec: string, from: string): string {
  return spec.startsWith('.') || /^#(?:internal|ui)\b/u.test(spec)
    ? relative(ROOT, Bun.resolveSync(spec, dirname(join(ROOT, from))))
    : spec;
}

async function visit(file: string, seen: Set<string>): Promise<void> {
  if (seen.has(file)) return;
  seen.add(file);
  if (!/\.tsx?$/u.test(file)) return;
  const code = await Bun.file(join(ROOT, file)).text();
  const specs = [...code.matchAll(/(?:\bfrom|\bimport\()\s*'(?<spec>[^']+)'/gu)];
  await Promise.all(specs.map((m) => visit(fileOf(m.groups?.['spec'] ?? '', file), seen)));
}

const entries = Object.values(pkg.exports).filter(
  (p): p is string => typeof p === 'string' && /\/manager(?:Helpers)?\.ts$/u.test(p),
);

test.each(entries)('%s: its types need neither JSX nor Preact', async (entry) => {
  const seen = new Set<string>();
  await visit(entry.replace('./', ''), seen);
  expect(
    [...seen].filter((f) => f.startsWith('#preact') || /^src\/client\/.*\.tsx$/u.test(f)),
  ).toEqual([]);
});
