import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { systemProbe } from '../bin/findBun';

describe('systemProbe', () => {
  const real = systemProbe((command, args) => {
    const res = spawnSync(command, args, { encoding: 'utf8' });
    return { status: res.status, stdout: res.stdout };
  });

  test('talks to the real machine', () => {
    expect(real.selfBun).toBe(process.execPath);
    expect(real.selfVersion).toBe(Bun.version);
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
