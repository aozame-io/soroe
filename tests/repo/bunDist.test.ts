import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { readDist } from '../../bin/fetchBun';
import { platformPackages } from '../../bin/findBun';

describe('bunDist.json', () => {
  test('pins the bun of mise.toml and package.json, for every package findBun can ask for', () => {
    const dist = readDist();
    const mise = readFileSync(join(import.meta.dir, '../..', 'mise.toml'), 'utf8');
    expect(/^bun = "([^"]+)"/mu.exec(mise)?.[1]).toBe(dist.version);
    const pkg: unknown = JSON.parse(
      readFileSync(join(import.meta.dir, '../..', 'package.json'), 'utf8'),
    );
    expect(pkg).toHaveProperty('packageManager', `bun@${dist.version}`);
    (
      [
        ['linux', 'x64', false],
        ['linux', 'x64', true],
        ['linux', 'arm64', false],
        ['linux', 'arm64', true],
        ['darwin', 'arm64', false],
        ['darwin', 'x64', false],
        ['win32', 'x64', false],
        ['win32', 'arm64', false],
        ['android', 'arm64', false],
        ['freebsd', 'x64', false],
      ] as const
    ).forEach(([platform, arch, musl]) => {
      const first = platformPackages(platform, arch, musl)[0] ?? '';
      expect(dist.packages[first]?.integrity).toStartWith('sha512-');
    });
  });

  test('package.json lists every bun package as an optional peer with the engines range', () => {
    const dist = readDist();
    const pkg: unknown = JSON.parse(
      readFileSync(join(import.meta.dir, '../..', 'package.json'), 'utf8'),
    );
    Object.keys(dist.packages).forEach((name) => {
      expect(pkg).toHaveProperty(['peerDependencies', name], `>=${dist.version}`);
      expect(pkg).toHaveProperty(['engines', 'bun'], `>=${dist.version}`);
      expect(pkg).toHaveProperty(['peerDependenciesMeta', name, 'optional'], true);
    });
    // npm installs optionalDependencies by default: no bun package may be one (80 MB)
    const optional = Object.keys(
      (pkg as { optionalDependencies?: object }).optionalDependencies ?? {},
    );
    expect(optional.filter((name) => name.startsWith('@oven/'))).toEqual([]);
  });
});
