/** Getting a Bun for the command and the Vitest plugin (bin/locateBun.js). */
import { afterEach, expect, spyOn, test } from 'bun:test';
import { chmod } from 'node:fs/promises';
import { join } from 'node:path';

import type { findBun } from '../../bin/findBun';
import { locateBun } from '../../bin/locateBun';
import { outside, removeProjects } from '../support/styleProject';

afterEach(removeProjects);

test('takes the Bun of this machine', () => {
  const { path } = locateBun();
  expect(path).not.toBe('');
});

test('without one, downloads it with npm; says what to do when that fails', async () => {
  const dir = await outside();
  await Bun.write(join(dir, 'npm'), '#!/bin/sh\necho "no network: $1" >&2\nexit 1\n');
  await chmod(join(dir, 'npm'), 0o755);
  const { PATH, SOROE_CACHE_DIR } = process.env;
  process.env['PATH'] = dir;
  process.env['SOROE_CACHE_DIR'] = join(dir, 'cache');
  const log = spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    const none = (probe: Parameters<typeof findBun>[0]): undefined => {
      expect(probe.versionOf(process.execPath)).toBe(Bun.version);
    };
    expect(() => locateBun(none)).toThrow('no network: pack');
    expect(String(log.mock.calls[0])).toContain('no suitable Bun found, downloading');
  } finally {
    log.mockRestore();
    process.env['PATH'] = PATH;
    if (SOROE_CACHE_DIR === undefined) Reflect.deleteProperty(process.env, 'SOROE_CACHE_DIR');
    else process.env['SOROE_CACHE_DIR'] = SOROE_CACHE_DIR;
  }
});
