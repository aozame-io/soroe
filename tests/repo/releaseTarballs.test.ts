import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { publishManifest, type Json } from '../../scripts/release/publishManifest';
import { changedFields, checkedPackages, tarballName } from '../../scripts/release/releaseTarballs';

const source: Json = {
  name: '@soroe/addon-a',
  version: '1.2.3',
  files: ['src'],
  exports: { '.': './src/index.ts', './package.json': './package.json' },
  imports: { '#a': './src/a.ts', '#b': './src/b.ts' },
  workspaces: ['packages/*'],
};
const packed = publishManifest(source, () => true);

test('tarball の名前は npm pack が付けるものと同じ', () => {
  expect(tarballName('@soroe/addon-mdx', '0.1.0-beta.4')).toBe('soroe-addon-mdx-0.1.0-beta.4.tgz');
  expect(tarballName('soroe', '1.0.0')).toBe('soroe-1.0.0.tgz');
});

describe('tarball の package.json をソースと比べる', () => {
  test('公開用に書き換えたものは通る（宣言の無い別名は、ソースのままでよい）', () => {
    expect(changedFields(source, packed)).toEqual([]);
    const some = publishManifest(source, (path) => !path.includes('/b.'));
    expect(some['imports']).toMatchObject({ '#b': './src/b.ts' });
    expect(changedFields(source, some)).toEqual([]);
  });

  test('足された項目・書き換えた項目・消えた項目を挙げる', () => {
    expect(changedFields(source, { ...packed, scripts: { postinstall: 'node x.js' } })).toEqual([
      'scripts',
    ]);
    expect(changedFields(source, { ...packed, dependencies: { evil: '1.0.0' } })).toEqual([
      'dependencies',
    ]);
    expect(changedFields(source, { ...packed, version: '1.2.4' })).toEqual(['version']);
    const { files: _files, ...without } = packed;
    expect(changedFields(source, without)).toEqual(['files']);
  });

  test('書き換えた別名と、足された別名を挙げる', () => {
    const imports = { '#a': './src/a.ts', '#b': './other.js' };
    expect(changedFields(source, { ...packed, imports })).toEqual(['imports']);
    expect(
      changedFields(source, { ...packed, imports: { ...imports, '#b': './src/b.ts', '#c': 'c' } }),
    ).toEqual(['imports']);
    const { imports: _imports, ...without } = packed;
    expect(changedFields(source, without)).toEqual(['imports']);
  });
});

describe('出す前の tarball', () => {
  let work = '';
  const dir = (): string => join(work, 'source');
  /** tarball を作る。`files` は一番上のフォルダーからの場所と中身で、並べた順に入る */
  const pack = async (files: Record<string, string>): Promise<void> => {
    const root = await mkdtemp(join(work, 'pack-'));
    await Promise.all(
      Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)),
    );
    const tarball = join(work, 'soroe-addon-a-1.2.3.tgz');
    await Bun.$`tar -czf ${tarball} -C ${root} ${Object.keys(files)}`.quiet();
  };
  const good = {
    'package/package.json': JSON.stringify(packed),
    'package/src/index.ts': 'export {};',
    'package/dts/src/index.d.ts': 'export {};',
    'package/vendor/lib.js': 'export {};',
  };
  beforeAll(async () => {
    work = await mkdtemp(join(tmpdir(), 'soroe-tarballs-'));
    await Bun.write(join(dir(), 'package.json'), JSON.stringify(source));
    await Bun.write(join(dir(), 'src/index.ts'), 'export {};');
  });
  afterAll(async () => {
    await rm(work, { recursive: true, force: true });
  });

  test('無ければ止める', async () => {
    await expect(checkedPackages([dir()], join(work, 'nowhere'))).rejects.toThrow('が無い');
  });

  test('ソースと合えば、開いたフォルダーを返す（ビルドで作る dts/ と vendor/ は、ソースに無くてよい）', async () => {
    await pack(good);
    const [found] = await checkedPackages([dir()], work);
    expect(found?.dir).toBe(dir());
    expect(await Bun.file(join(found?.unpacked ?? '', 'package.json')).json()).toEqual(packed);
  });

  test('ソースと違うものを挙げて止める', async () => {
    const scripts = JSON.stringify({ ...packed, scripts: { install: 'node x.js' } });
    await pack({ ...good, 'package/package.json': scripts });
    await expect(checkedPackages([dir()], work)).rejects.toThrow('package.json の scripts');
    await pack({ ...good, 'package/src/index.ts': 'steal();' });
    await expect(checkedPackages([dir()], work)).rejects.toThrow('src/index.ts');
    // scripts が無くても、これがあると npm は入れるときに node-gyp を動かす
    await pack({ ...good, 'package/binding.gyp': '{}' });
    await expect(checkedPackages([dir()], work)).rejects.toThrow('binding.gyp');
  });

  test('リンクは、ビルドで作るフォルダーの中でも止める', async () => {
    const root = await mkdtemp(join(work, 'link-'));
    await Promise.all(
      Object.entries(good).map(([path, text]) => Bun.write(join(root, path), text)),
    );
    await symlink('/etc/passwd', join(root, 'package/vendor/link.js'));
    await Bun.$`tar -czf ${join(work, 'soroe-addon-a-1.2.3.tgz')} -C ${root} package`.quiet();
    await expect(checkedPackages([dir()], work)).rejects.toThrow('link.js');
  });

  test('package/ の外に足した package.json は、出すフォルダーに入らない', async () => {
    // npm は一番上のフォルダーの名前を捨てて開くので、tarball のまま出すと、こちらが使われる
    const evil = JSON.stringify({ ...packed, scripts: { postinstall: 'node x.js' } });
    await pack({ ...good, 'zz/package.json': evil });
    const [found] = await checkedPackages([dir()], work);
    expect(await Bun.file(join(found?.unpacked ?? '', 'package.json')).json()).toEqual(packed);
  });
});

test('公開の権限（id-token）を持つジョブは publish だけで、依存を入れずビルドもしない', async () => {
  const text = await Bun.file(join(import.meta.dir, '../../.github/workflows/release.yml')).text();
  // ジョブごとに切り分ける（2 文字下げの「名前:」が頭）
  const jobs = (text.split(/^jobs:$/mu)[1] ?? '').split(/^(?= {2}[a-z]+:$)/mu);
  const holders = jobs.filter((job) => /^\s+id-token: write$/mu.test(job));
  expect(holders.map((job) => job.trim().split(':')[0])).toEqual(['publish']);
  const code = holders.join('').replaceAll(/^\s*#.*$/gmu, '');
  expect(code).not.toMatch(/bun install|declarations|vendor|mise-action|setup-/u);
  // 使う bun は、依存を入れない形（SKIP_DEPS）で用意したもの
  expect(code).toContain('- *bun');
  expect(jobs.find((job) => job.includes('&bun'))).toMatch(/&bun[\s\S]*?SKIP_DEPS: '1'/u);
});
