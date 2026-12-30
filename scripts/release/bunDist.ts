/**
 * Writes bin/bunDist.json: for the bun version in mise.toml, the sha512 integrity of every
 * `@oven/bun-<OS>-<CPU>` package that bin/findBun.js can ask for (`mise run update:bun-dist`).
 *
 * bin/fetchBun.js downloads one of them at first run when no bun is installed, and refuses a
 * tarball whose hash is not the one written here. Re-run this after changing bun in mise.toml
 * (tests/repo/fetchBun.test.ts fails until the versions match).
 */
import { writeFile } from 'node:fs/promises';

import { platformPackages } from '../../bin/findBun';

const mise = await Bun.file('mise.toml').text();
const version = /^bun = "(?<v>[^"]+)"/mu.exec(mise)?.groups?.['v'];
if (version === undefined) throw new Error('bun version not found in mise.toml');

const targets: [string, string, boolean][] = [];
['darwin', 'linux', 'android', 'freebsd', 'win32'].forEach((platform) => {
  ['x64', 'arm64'].forEach((arch) => {
    (platform === 'linux' ? [false, true] : [false]).forEach((musl) => {
      targets.push([platform, arch, musl]);
    });
  });
});
const names = [...new Set(targets.flatMap(([p, a, m]) => platformPackages(p, a, m)))].toSorted();

const registry = (process.env['npm_config_registry'] ?? 'https://registry.npmjs.org/').replace(
  /\/?$/u,
  '/',
);

type Entry = { integrity: string; unpackedSize: number };

async function lookup(name: string): Promise<[string, Entry] | undefined> {
  const res = await fetch(`${registry}${name}/${version ?? ''}`);
  if (res.status === 404) {
    console.warn(`skip ${name}@${version ?? ''} (not published)`);
    return undefined;
  }
  if (!res.ok) throw new Error(`${name}@${version ?? ''}: HTTP ${String(res.status)}`);
  const meta: unknown = await res.json();
  const dist = typeof meta === 'object' && meta !== null && 'dist' in meta ? meta.dist : undefined;
  if (
    typeof dist !== 'object' ||
    dist === null ||
    !('integrity' in dist) ||
    typeof dist.integrity !== 'string' ||
    !('unpackedSize' in dist) ||
    typeof dist.unpackedSize !== 'number'
  )
    throw new Error(`${name}@${version ?? ''}: no dist.integrity in the registry`);
  return [name, { integrity: dist.integrity, unpackedSize: dist.unpackedSize }];
}

const looked = await Promise.all(names.map(lookup));
const found = looked.filter((e) => e !== undefined);
const packages = Object.fromEntries(found);
await writeFile('bin/bunDist.json', `${JSON.stringify({ version, packages }, null, 2)}\n`);
console.warn(`bin/bunDist.json: bun ${version}, ${String(found.length)} packages`);
