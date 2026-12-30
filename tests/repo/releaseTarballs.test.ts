import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { publishManifest, type Json } from '../../scripts/publishManifest';
import { changedFields, checkedTarballs, tarballName } from '../../scripts/releaseTarballs';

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
  const pack = async (json: Json): Promise<void> => {
    await mkdir(join(work, 'package'), { recursive: true });
    await Bun.write(join(work, 'package/package.json'), JSON.stringify(json));
    await Bun.$`tar -czf ${join(work, 'soroe-addon-a-1.2.3.tgz')} -C ${work} package`.quiet();
  };
  beforeAll(async () => {
    work = await mkdtemp(join(tmpdir(), 'soroe-tarballs-'));
    await Bun.write(join(dir(), 'package.json'), JSON.stringify(source));
  });
  afterAll(async () => {
    await rm(work, { recursive: true, force: true });
  });

  test('無ければ止める', async () => {
    await expect(checkedTarballs([dir()], join(work, 'nowhere'))).rejects.toThrow('が無い');
  });

  test('ソースと合えば場所を返し、合わなければ項目の名前を出して止める', async () => {
    await pack(packed);
    expect(await checkedTarballs([dir()], work)).toEqual([
      { dir: dir(), tarball: join(work, 'soroe-addon-a-1.2.3.tgz') },
    ]);
    await pack({ ...packed, scripts: { install: 'node x.js' } });
    await expect(checkedTarballs([dir()], work)).rejects.toThrow('scripts');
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
