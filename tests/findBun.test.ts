import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { explainMissing } from '../bin/explainMissing';
import {
  atLeast,
  findBun,
  minBunVersion,
  parseVersion,
  platformPackages,
  systemProbe,
} from '../bin/findBun';

type Probe = Parameters<typeof findBun>[0];

const BIG = 50_000_000;
const from = '/app/node_modules/web-catalog/package.json';
const options = { from, minVersion: '1.5.0' };

/** 何も見つからない手元。必要なところだけ上書きして使う */
function probe(overrides: Partial<Probe> = {}): Probe {
  return {
    env: {},
    platform: 'linux',
    arch: 'x64',
    isMusl: () => false,
    selfBun: undefined,
    which: () => undefined,
    versionOf: () => undefined,
    resolve: () => undefined,
    sizeOf: () => undefined,
    ...overrides,
  };
}

/** `files` にあるパスだけが解決でき、その大きさを返す */
function fileSystem(files: Record<string, number>, resolveMap: Record<string, string>) {
  return {
    resolve: (base: string, request: string) => resolveMap[`${base} ${request}`],
    sizeOf: (path: string) => files[path],
  };
}

describe('versions', () => {
  test('parseVersion reads the first x.y.z', () => {
    expect(parseVersion('1.5.0')).toEqual([1, 5, 0]);
    expect(parseVersion('>=1.12.3-canary.1')).toEqual([1, 12, 3]);
    expect(parseVersion('nope')).toBeUndefined();
  });

  test('atLeast compares numerically and rejects unreadable versions', () => {
    expect(atLeast('1.5.0', '1.5.0')).toBe(true);
    expect(atLeast('1.10.0', '1.5.0')).toBe(true);
    expect(atLeast('2.0.0', '1.5.9')).toBe(true);
    expect(atLeast('1.4.4', '1.5.0')).toBe(false);
    expect(atLeast('garbage', '1.5.0')).toBe(false);
  });

  test('minBunVersion reads engines.bun', () => {
    expect(minBunVersion({ engines: { bun: '>=1.5.0' } })).toBe('1.5.0');
    expect(minBunVersion({ engines: {} })).toBe('0.0.0');
    expect(minBunVersion(null)).toBe('0.0.0');
  });
});

describe('platformPackages', () => {
  test('names packages like the bun package does', () => {
    expect(platformPackages('linux', 'x64', false)).toEqual([
      '@oven/bun-linux-x64',
      '@oven/bun-linux-x64-baseline',
    ]);
    expect(platformPackages('linux', 'arm64', true)).toEqual(['@oven/bun-linux-aarch64-musl']);
    expect(platformPackages('darwin', 'arm64', false)).toEqual(['@oven/bun-darwin-aarch64']);
    expect(platformPackages('win32', 'x64', false)).toEqual([
      '@oven/bun-windows-x64',
      '@oven/bun-windows-x64-baseline',
    ]);
    expect(platformPackages('android', 'arm64', false)).toEqual([
      '@oven/bun-linux-aarch64-android',
    ]);
    expect(platformPackages('sunos', 'x64', false)).toEqual([]);
    expect(platformPackages('linux', 'ia32', false)).toEqual([]);
  });
});

describe('findBun', () => {
  test('WEB_CATALOG_BUN wins over everything', () => {
    const found = findBun(
      probe({
        env: { WEB_CATALOG_BUN: '/opt/bun' },
        selfBun: '/self',
        which: () => '/usr/bin/bun',
        versionOf: () => '9.9.9',
      }),
      options,
    );
    expect(found).toEqual({ path: '/opt/bun', source: 'env' });
  });

  test('reuses the running bun', () => {
    expect(findBun(probe({ selfBun: '/self/bun' }), options)).toEqual({
      path: '/self/bun',
      source: 'self',
    });
  });

  test('prefers bun on PATH when it is new enough', () => {
    const found = findBun(
      probe({ which: () => '/usr/local/bin/bun', versionOf: () => '1.5.2\n' }),
      options,
    );
    expect(found).toEqual({ path: '/usr/local/bin/bun', source: 'path' });
  });

  test('skips an old bun on PATH and falls back to the package', () => {
    const bunPkg = '/app/node_modules/bun/package.json';
    const found = findBun(
      probe({
        which: () => '/usr/bin/bun',
        versionOf: () => '1.4.4',
        ...fileSystem(
          { '/app/node_modules/bun/bin/bun.exe': BIG },
          { [`${from} bun/package.json`]: bunPkg },
        ),
      }),
      options,
    );
    expect(found).toEqual({ path: '/app/node_modules/bun/bin/bun.exe', source: 'package' });
  });

  test('without postinstall (pnpm v10), uses @oven/bun-* next to the bun package', () => {
    const bunPkg = '/app/node_modules/.pnpm/bun@1.5.0/node_modules/bun/package.json';
    const oven = '/app/node_modules/.pnpm/bun@1.5.0/node_modules/@oven/bun-linux-x64';
    const found = findBun(
      probe({
        ...fileSystem(
          {
            // postinstall の走っていない bun.exe は小さなシェルスクリプト
            '/app/node_modules/.pnpm/bun@1.5.0/node_modules/bun/bin/bun.exe': 450,
            [`${oven}/bin/bun`]: BIG,
          },
          {
            [`${from} bun/package.json`]: bunPkg,
            [`${bunPkg} @oven/bun-linux-x64/package.json`]: `${oven}/package.json`,
          },
        ),
      }),
      options,
    );
    expect(found).toEqual({ path: `${oven}/bin/bun`, source: 'package' });
  });

  test('finds a hoisted @oven package and uses bun.exe on Windows', () => {
    const oven = 'C:/app/node_modules/@oven/bun-windows-x64';
    const found = findBun(
      probe({
        platform: 'win32',
        ...fileSystem(
          { [join(oven, 'bin/bun.exe')]: BIG },
          { [`${from} @oven/bun-windows-x64/package.json`]: `${oven}/package.json` },
        ),
      }),
      options,
    );
    expect(found).toEqual({ path: join(oven, 'bin/bun.exe'), source: 'package' });
  });

  test('tries the baseline build after the regular one', () => {
    const base = '/app/node_modules/@oven/bun-linux-x64-baseline';
    const found = findBun(
      probe({
        ...fileSystem(
          { [`${base}/bin/bun`]: BIG },
          { [`${from} @oven/bun-linux-x64-baseline/package.json`]: `${base}/package.json` },
        ),
      }),
      options,
    );
    expect(found?.path).toBe(`${base}/bin/bun`);
  });

  test('ignores binaries inside a yarn PnP zip', () => {
    const zipped = '/app/.yarn/cache/oven-bun.zip/node_modules/@oven/bun-linux-x64';
    const found = findBun(
      probe({
        ...fileSystem(
          { [`${zipped}/bin/bun`]: BIG },
          { [`${from} @oven/bun-linux-x64/package.json`]: `${zipped}/package.json` },
        ),
      }),
      options,
    );
    expect(found).toBeUndefined();
  });

  test('returns undefined when nothing usable exists', () => {
    expect(findBun(probe(), options)).toBeUndefined();
  });
});

describe('explainMissing', () => {
  test('a failed download: the reason and how to provide bun without the network', () => {
    const text = explainMissing(probe(), options, new Error('npm pack に失敗しました\nE403'));
    expect(text).toContain('bun 1.5.0 以上が見つかりませんでした');
    expect(text).toContain('bun を取ってこられませんでした');
    expect(text).toContain('    npm pack に失敗しました\n    E403');
    expect(text).toContain('npm i -D @oven/bun-linux-x64@1.5.0');
    expect(text).toContain('WEB_CATALOG_CACHE_DIR');
    expect(text).toContain('WEB_CATALOG_BUN');
    expect(text).not.toContain('postinstall');
    expect(explainMissing(probe(), options, 'offline')).toContain('    offline');
    expect(explainMissing(probe(), options)).not.toContain('    undefined');
  });

  test('an old bun on PATH is named with its version', () => {
    const text = explainMissing(
      probe({ which: () => '/usr/bin/bun', versionOf: () => '1.4.4' }),
      options,
    );
    expect(text).toContain('/usr/bin/bun）は 1.4.4');
    expect(text).toContain('bun upgrade');
  });

  test('a blocked bun postinstall points to pnpm approve-builds', () => {
    const bunPkg = '/app/node_modules/bun/package.json';
    const text = explainMissing(
      probe(
        fileSystem(
          { '/app/node_modules/bun/bin/bun.exe': 450 },
          { [`${from} bun/package.json`]: bunPkg },
        ),
      ),
      options,
    );
    expect(text).toContain('pnpm approve-builds');
    expect(text).toContain('--allow-build=bun');
  });

  test('an unsupported platform says so instead of suggesting a reinstall', () => {
    const text = explainMissing(
      probe({ platform: 'linux', arch: 'ia32', isMusl: () => true }),
      options,
    );
    expect(text).toContain('linux-ia32-musl');
    expect(text).not.toContain('取ってこられませんでした');
  });
});

describe('systemProbe', () => {
  const real = systemProbe((command, args) => {
    const res = spawnSync(command, args, { encoding: 'utf8' });
    return { status: res.status, stdout: res.stdout };
  });

  test('talks to the real machine', () => {
    expect(real.selfBun).toBe(process.execPath);
    expect(typeof real.isMusl()).toBe('boolean');
    expect(real.versionOf(process.execPath)).toBe(Bun.version);
    expect(real.versionOf('web-catalog-no-such-command')).toBeUndefined();
    expect(real.which('web-catalog-no-such-command')).toBeUndefined();
    expect(real.resolve(import.meta.path, './helpers')).toBe(join(import.meta.dir, 'helpers.ts'));
    expect(real.resolve(import.meta.path, 'no-such-package')).toBeUndefined();
    expect(real.sizeOf(import.meta.path)).toBeGreaterThan(0);
    expect(real.sizeOf('/no/such/file')).toBeUndefined();
  });

  test('which finds the real file on PATH and skips directories without it', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'wc-which-'));
    try {
      await writeFile(join(dir, 'fake-bun'), '');
      await symlink(join(dir, 'fake-bun'), join(dir, 'linked-bun'));
      const saved = process.env['PATH'];
      process.env['PATH'] = ['', '/no/such/dir', dir].join(delimiter);
      try {
        expect(real.which('linked-bun')).toBe(await realpath(join(dir, 'fake-bun')));
      } finally {
        process.env['PATH'] = saved;
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('a failing command is treated as missing', () => {
    const failing = systemProbe(() => ({ status: 1, stdout: '' }));
    expect(failing.versionOf('bun')).toBeUndefined();
    const throwing = systemProbe(() => {
      throw new Error('ENOENT');
    });
    expect(throwing.versionOf('bun')).toBeUndefined();
  });
});
