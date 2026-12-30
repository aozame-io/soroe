/** `staticDirs` (Storybook's main.ts option): which folders are served and copied, and where. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  copyStaticDirs,
  defaultStaticDirs,
  resolveStaticDirs,
  staticFile,
  toStaticDirEntries,
} from '../../src/server/config/staticDirs';

let root = '';

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-static-'));
  await Bun.write(join(root, 'public/mockServiceWorker.js'), 'sw');
  await Bun.write(join(root, 'public/logo.svg'), 'public logo');
  await Bun.write(join(root, 'assets/logo.svg'), 'assets logo');
  await Bun.write(join(root, 'assets/deep/a.txt'), 'a');
  await Bun.write(join(root, 'secret.txt'), 'no');
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('staticDirs', () => {
  test('config entries: strings and { from, to }; others are dropped', () => {
    expect(toStaticDirEntries(undefined)).toBeUndefined();
    expect(toStaticDirEntries(['public', { from: 'a', to: '/b' }, 1, { from: 'x' }])).toEqual([
      'public',
      { from: 'a', to: '/b' },
    ]);
  });

  test('public/ by default, nothing without it; missing folders are an error', async () => {
    expect(await defaultStaticDirs(root)).toEqual(['public']);
    expect(await defaultStaticDirs(join(root, 'assets/deep'))).toEqual([]);
    expect(await resolveStaticDirs(['public', { from: 'assets', to: 'static/' }], root)).toEqual([
      { from: join(root, 'public'), to: '/' },
      { from: join(root, 'assets'), to: '/static/' },
    ]);
    expect(await resolveStaticDirs([{ from: 'assets', to: '/' }], root)).toEqual([
      { from: join(root, 'assets'), to: '/' },
    ]);
    await expect(resolveStaticDirs(['nope'], root)).rejects.toThrow('staticDirs:');
  });

  test('serves from the first folder that has the file, never outside it', async () => {
    const dirs = await resolveStaticDirs(
      ['public', { from: 'assets', to: '/static' }, 'assets'],
      root,
    );
    const text = async (p: string): Promise<string | undefined> => {
      const file = await staticFile(dirs, p);
      return file?.text();
    };
    expect(await text('/mockServiceWorker.js')).toBe('sw');
    expect(await text('/logo.svg')).toBe('public logo');
    expect(await text('/static/logo.svg')).toBe('assets logo');
    expect(await text('/deep/a.txt')).toBe('a');
    expect(await text('/static/deep/a.txt')).toBe('a');
    expect(await text('/missing.txt')).toBeUndefined();
    expect(await text('/%2E%2E/secret.txt')).toBeUndefined();
    expect(await text('/static/%2E%2E/%2E%2E/secret.txt')).toBeUndefined();
    expect(await text('/..%2Fsecret.txt')).toBeUndefined();
    // `%` that encodes nothing is no file, not an error
    expect(await text('/%E0%A4%A')).toBeUndefined();
    expect(await text('/%')).toBeUndefined();
  });

  test('copies every folder to its place; earlier folders win', async () => {
    const dirs = await resolveStaticDirs(
      ['public', { from: 'assets', to: '/static' }, 'assets'],
      root,
    );
    const out = join(root, 'out');
    await mkdir(out, { recursive: true });
    await copyStaticDirs(dirs, out);
    expect(await Bun.file(join(out, 'mockServiceWorker.js')).text()).toBe('sw');
    expect(await Bun.file(join(out, 'logo.svg')).text()).toBe('public logo');
    expect(await Bun.file(join(out, 'static/logo.svg')).text()).toBe('assets logo');
    expect(await Bun.file(join(out, 'deep/a.txt')).text()).toBe('a');
  });
});
