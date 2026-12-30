import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { systemProbe } from '../../bin/findBun';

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
    expect(real.versionOf('soroe-no-such-command')).toBeUndefined();
    expect(real.which('soroe-no-such-command')).toBeUndefined();
    expect(real.resolve(import.meta.path, '../support/helpers')).toBe(
      join(import.meta.dir, '../support/helpers.ts'),
    );
    expect(real.resolve(import.meta.path, 'no-such-package')).toBeUndefined();
    expect(real.sizeOf(import.meta.path)).toBeGreaterThan(0);
    expect(real.sizeOf('/no/such/file')).toBeUndefined();
  });

  test('which finds the file on PATH and skips directories without it', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-which-'));
    try {
      await writeFile(join(dir, 'fake-bun'), '');
      await symlink(join(dir, 'fake-bun'), join(dir, 'linked-bun'));
      const saved = process.env['PATH'];
      process.env['PATH'] = ['', '/no/such/dir', dir].join(delimiter);
      try {
        expect(real.which('linked-bun')).toBe(join(dir, 'linked-bun'));
      } finally {
        process.env['PATH'] = saved;
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test.skipIf(process.platform === 'win32')(
    'a version manager shim (a link that looks at the name it is called by) runs as bun',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'soroe-shim-'));
      const saved = process.env['PATH'];
      try {
        const manager = join(dir, 'manager');
        await writeFile(
          manager,
          '#!/bin/sh\ncase "$0" in */bun) echo 1.5.0 ;; *) echo 2026.12.13 ;; esac\n',
          { mode: 0o755 },
        );
        await mkdir(join(dir, 'shims'));
        await symlink(manager, join(dir, 'shims', 'bun'));
        process.env['PATH'] = join(dir, 'shims');
        expect(real.versionOf(real.which('bun') ?? '')).toBe('1.5.0');
      } finally {
        process.env['PATH'] = saved;
        await rm(dir, { recursive: true, force: true });
      }
    },
  );

  test('a failing command is treated as missing', () => {
    const failing = systemProbe(() => ({ status: 1, stdout: '' }));
    expect(failing.versionOf('bun')).toBeUndefined();
    const throwing = systemProbe(() => {
      throw new Error('ENOENT');
    });
    expect(throwing.versionOf('bun')).toBeUndefined();
  });
});
