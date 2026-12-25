import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import {
  cachedPath,
  cacheDir,
  extractFile,
  fetchBun,
  matchesIntegrity,
  systemFetchEnv,
} from '../../bin/fetchBun';
import { platformPackages } from '../../bin/findBun';

type FetchEnv = Parameters<typeof fetchBun>[0];

/** ustar の 1 エントリー（typeflag 付き） */
function tarEntry(name: string, body: Buffer | string, type = '0', prefix = ''): Buffer {
  const data = Buffer.from(body);
  const header = Buffer.alloc(512);
  header.write(name, 0, 100);
  header.write(`${data.length.toString(8).padStart(11, '0')}\0`, 124);
  header.write(type, 156);
  header.write('ustar\0', 257);
  header.write(prefix, 345, 155);
  const padded = Buffer.alloc(Math.ceil(data.length / 512) * 512);
  data.copy(padded);
  return Buffer.concat([header, padded]);
}
const tgz = (...entries: Buffer[]) => gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]));
const exeText = '#!/bin/sh\necho fake\n';
const sri = (data: Buffer) => `sha512-${createHash('sha512').update(data).digest('base64')}`;

const dirs: string[] = [];
afterEach(() => {
  dirs.splice(0).forEach((d) => {
    rmSync(d, { recursive: true, force: true });
  });
});
const readdir = (d: string) => (existsSync(d) ? readdirSync(d) : []);
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'soroe-fetchbun-'));
  dirs.push(d);
  return d;
};

describe('cacheDir', () => {
  test('SOROE_CACHE_DIR wins, then the OS cache location', () => {
    expect(cacheDir({ SOROE_CACHE_DIR: '/c' }, 'linux', '/h')).toBe('/c');
    expect(cacheDir({ XDG_CACHE_HOME: '/x' }, 'linux', '/h')).toBe('/x/soroe');
    expect(cacheDir({ SOROE_CACHE_DIR: '', XDG_CACHE_HOME: '' }, 'freebsd', '/h')).toBe(
      '/h/.cache/soroe',
    );
    expect(cacheDir({}, 'darwin', '/h')).toBe('/h/Library/Caches/soroe');
    expect(cacheDir({ LOCALAPPDATA: '/l' }, 'win32', '/h')).toBe(join('/l', 'soroe'));
    expect(cacheDir({}, 'win32', '/h')).toBe(join('/h', 'AppData', 'Local', 'soroe'));
  });

  test('cachedPath keeps one folder per version and package', () => {
    expect(cachedPath('/c', '1.5.0', '@oven/bun-linux-x64', 'linux')).toBe(
      '/c/bun-1.5.0/bun-linux-x64/bun',
    );
    expect(cachedPath('/c', '1.5.0', '@oven/bun-windows-x64', 'win32')).toBe(
      join('/c', 'bun-1.5.0', 'bun-windows-x64', 'bun.exe'),
    );
  });
});

describe('extractFile', () => {
  test('finds a file by name, also behind a ustar prefix or a pax path', () => {
    const archive = tgz(
      tarEntry('package/package.json', '{}'),
      tarEntry('package/bin', '', '5'),
      tarEntry('bun', 'from-prefix', '0', 'package/x'),
      tarEntry('PaxHeader', '30 path=package/long/name/bun\n', 'x'),
      tarEntry('short', 'from-pax'),
      tarEntry('package/bin/bun', Buffer.alloc(700, 7)),
    );
    expect(extractFile(archive, 'package/bin/bun')).toEqual(Buffer.alloc(700, 7));
    expect(extractFile(archive, 'package/x/bun')?.toString()).toBe('from-prefix');
    expect(extractFile(archive, 'package/long/name/bun')?.toString()).toBe('from-pax');
    expect(extractFile(archive, 'package/bin')).toBeUndefined();
    expect(extractFile(archive, 'nope')).toBeUndefined();
  });

  test('a pax header without a path changes nothing', () => {
    const archive = tgz(tarEntry('PaxHeader', '20 mtime=1234567\n', 'x'), tarEntry('a', 'A'));
    expect(extractFile(archive, 'a')?.toString()).toBe('A');
  });
});

describe('matchesIntegrity', () => {
  test('checks sha512 and refuses other forms', () => {
    const data = Buffer.from('bun');
    expect(matchesIntegrity(data, sri(data))).toBe(true);
    expect(matchesIntegrity(Buffer.from('other'), sri(data))).toBe(false);
    expect(matchesIntegrity(data, `sha1-${createHash('sha1').update(data).digest('base64')}`)).toBe(
      false,
    );
    expect(matchesIntegrity(data, 'garbage')).toBe(false);
  });
});

describe('fetchBun', () => {
  const exe = Buffer.alloc(1000, 1);
  const pkg = (bin = 'bun') =>
    tgz(tarEntry('package/package.json', '{}'), tarEntry(`package/bin/${bin}`, exe));

  /** npm pack の代わりに tarball を書くだけの手元 */
  function io(archive: Buffer, overrides: Partial<FetchEnv> = {}) {
    const cache = tmp();
    const calls: string[][] = [];
    const logs: string[] = [];
    const env: FetchEnv = {
      env: { SOROE_CACHE_DIR: cache },
      platform: 'linux',
      home: '/h',
      npm: (cwd, args) => {
        calls.push(args);
        writeFileSync(join(cwd, 'oven-bun.tgz'), archive);
        return { status: 0, stdout: 'oven-bun.tgz\n', stderr: '' };
      },
      log: (m) => {
        logs.push(m);
      },
      lacksAvx2: () => false,
      ...overrides,
    };
    return { env, cache, calls, logs };
  }
  const dist = (
    archive: Buffer,
    names = ['@oven/bun-linux-x64', '@oven/bun-linux-x64-baseline'],
  ) => ({
    version: '1.5.0',
    packages: Object.fromEntries(
      names.map((n) => [n, { integrity: sri(archive), unpackedSize: 159_000_000 }]),
    ),
  });
  const names = platformPackages('linux', 'x64', false);

  test('downloads once with npm pack, checks the hash, then reuses the cache', () => {
    const archive = pkg();
    const t = io(archive);
    const first = fetchBun(t.env, { dist: dist(archive), names });
    const target = join(t.cache, 'bun-1.5.0', 'bun-linux-x64', 'bun');
    expect(first).toEqual({ path: target, source: 'download' });
    expect(readFileSync(target)).toEqual(exe);
    expect(statSync(target).mode & 0o111).not.toBe(0);
    expect(t.calls).toEqual([
      ['pack', '@oven/bun-linux-x64@1.5.0', '--silent', '--ignore-scripts'],
    ]);
    expect(t.logs.join('\n')).toContain('about 159 MB');
    // 作業ディレクトリは残さない
    expect(readdir(t.cache)).toEqual(['bun-1.5.0']);

    expect(fetchBun(t.env, { dist: dist(archive), names })).toEqual({
      path: target,
      source: 'cache',
    });
    expect(t.calls).toHaveLength(1);
  });

  test('takes the baseline build on a CPU without AVX2, and bun.exe on Windows', () => {
    const archive = pkg('bun.exe');
    const t = io(archive, { platform: 'win32', lacksAvx2: () => true });
    const winNames = platformPackages('win32', 'x64', false);
    const found = fetchBun(t.env, { dist: dist(archive, winNames), names: winNames });
    expect(found.path).toBe(join(t.cache, 'bun-1.5.0', 'bun-windows-x64-baseline', 'bun.exe'));
    expect(t.calls[0]?.[1]).toBe('@oven/bun-windows-x64-baseline@1.5.0');
  });

  test('refuses a tarball whose hash differs and leaves nothing behind', () => {
    const t = io(pkg());
    const wrong = dist(Buffer.from('something else'));
    expect(() => fetchBun(t.env, { dist: wrong, names })).toThrow(
      'does not match the hash pinned in soroe',
    );
    expect(readdir(t.cache)).toEqual([]);
  });

  test('a failing npm pack, a tarball without bun, or no build for this platform', () => {
    const failing = io(pkg(), {
      npm: () => ({ status: 1, stdout: '', stderr: ' E403 Forbidden \n' }),
    });
    expect(() => fetchBun(failing.env, { dist: dist(pkg()), names })).toThrow(
      'npm pack @oven/bun-linux-x64@1.5.0 failed\nE403 Forbidden',
    );

    const empty = tgz(tarEntry('package/package.json', '{}'));
    const t = io(empty);
    expect(() => fetchBun(t.env, { dist: dist(empty), names })).toThrow(
      'does not contain the Bun executable',
    );

    expect(() => fetchBun(t.env, { dist: dist(empty), names: [] })).toThrow(
      'Bun 1.5.0 is not available for this platform',
    );
  });
});

describe('systemFetchEnv', () => {
  test('runs npm through the given runner and reads the machine', () => {
    const seen: unknown[] = [];
    const real = systemFetchEnv((command, args, cwd) => {
      seen.push([command, args, cwd]);
      return { status: 0, stdout: 'x', stderr: '' };
    });
    expect(real.npm('/w', ['pack'])).toEqual({ status: 0, stdout: 'x', stderr: '' });
    expect(seen).toEqual([[process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack'], '/w']]);
    expect(real.platform).toBe(process.platform);
    expect(typeof real.lacksAvx2()).toBe('boolean');
    const errors: string[] = [];
    const original = console.error;
    console.error = (m: string) => {
      errors.push(m);
    };
    try {
      real.log('hello');
    } finally {
      console.error = original;
    }
    expect(errors).toEqual(['hello']);
  });

  test('downloads a real (tiny) package with npm pack end to end', () => {
    // 本物の npm pack の出力（ファイル名だけを 1 行）を読めるか。ネットワークは使わず、手元のフォルダーを pack する
    const src = tmp();
    writeFileSync(
      join(src, 'package.json'),
      JSON.stringify({ name: 'fake-bun', version: '1.0.0', files: ['bin'] }),
    );
    mkdirSync(join(src, 'bin'));
    writeFileSync(join(src, 'bin', 'bun'), exeText);
    const run = (command: string, args: string[], cwd: string) => {
      const res = spawnSync(command, args, { cwd, encoding: 'utf8' });
      return { status: res.status, stdout: res.stdout, stderr: res.stderr };
    };
    const packed = spawnSync(
      'npm',
      ['pack', src, '--silent', '--ignore-scripts', '--pack-destination', src],
      { encoding: 'utf8' },
    );
    if (packed.status !== 0) throw new Error(packed.stderr);
    const archive = readFileSync(join(src, packed.stdout.trim()));
    const cache = tmp();
    const found = fetchBun(
      {
        ...systemFetchEnv(run),
        env: { SOROE_CACHE_DIR: cache },
        platform: 'linux',
        npm: (cwd) => run('npm', ['pack', src, '--silent', '--ignore-scripts'], cwd),
        log: () => undefined,
        lacksAvx2: () => false,
      },
      {
        dist: {
          version: '1.0.0',
          packages: { '@oven/bun-linux-x64': { integrity: sri(archive), unpackedSize: 1 } },
        },
        names: ['@oven/bun-linux-x64'],
      },
    );
    expect(readFileSync(found.path, 'utf8')).toBe(exeText);
  });
});
