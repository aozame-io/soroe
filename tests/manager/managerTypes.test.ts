/**
 * An addon author's type check reads the declarations of `@soroe/soroe/manager` (scripts/release/declarations.ts
 * writes them) and every file that these name. The catalog's own screens are Preact components: their
 * JSX would fail that check in a project without a `jsx` setting, and Preact's types are not installed
 * there. So no declaration that the public modules reach may name one of them. What only the code
 * inside a module uses is not in its declaration, and does no harm.
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

import pkg from '../../package.json';

const ROOT = join(import.meta.dir, '../..');

const entries = Object.values(pkg.exports).filter(
  (p): p is string => typeof p === 'string' && /\/manager(?:Helpers)?\.ts$/u.test(p),
);

let out = '';
beforeAll(async () => {
  out = await mkdtemp(join(tmpdir(), 'soroe-manager-types-'));
  await Bun.build({
    entrypoints: entries.map((entry) => join(ROOT, entry)),
    root: ROOT,
    outdir: out,
    target: 'bun',
    packages: 'external',
    dts: true,
    minify: { identifiers: true },
    tsconfig: join(ROOT, 'tsconfig.json'),
  });
});
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

/** The declaration that a specifier written in `from` stands for, or itself when it is not one of ours. */
const fileOf = (spec: string, from: string): string =>
  spec.startsWith('.')
    ? relative(out, resolve(dirname(join(out, from)), spec)).replace(/\.[jt]sx?$/u, '.d.ts')
    : spec;

async function visit(file: string, seen: Set<string>): Promise<void> {
  if (seen.has(file)) return;
  seen.add(file);
  if (!file.endsWith('.d.ts')) return;
  const code = await Bun.file(join(out, file)).text();
  const specs = [...code.matchAll(/(?:\bfrom|\bimport\()\s*['"](?<spec>[^'"]+)['"]/gu)];
  await Promise.all(specs.map((m) => visit(fileOf(m.groups?.['spec'] ?? '', file), seen)));
}

test.each(entries)('%s: its types need neither JSX nor Preact', async (entry) => {
  const seen = new Set<string>();
  await visit(entry.replace('./', '').replace(/\.ts$/u, '.d.ts'), seen);
  expect([...seen].filter((file) => /preact/iu.test(file))).toEqual([]);
});
