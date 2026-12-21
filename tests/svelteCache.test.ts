/** The Svelte plugin's compile cache: a component compiles once per compiler version and text. */
import { expect, test } from 'bun:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cachedCompile } from '../src/plugins/svelte';

test('the first call compiles, the same key reads the file, another key compiles again', async () => {
  const dir = join(await mkdtemp(join(tmpdir(), 'soroe-svelte-')), 'nested');
  try {
    let compiled = 0;
    const compile = (): string => {
      compiled += 1;
      return `export default ${compiled};`;
    };
    const key = ['5.0.0', 'component', '/a/B.svelte', '<p>hi</p>'];
    expect(await cachedCompile(dir, key, compile)).toBe('export default 1;');
    expect(await cachedCompile(dir, key, compile)).toBe('export default 1;');
    expect(await cachedCompile(dir, ['5.0.1', ...key.slice(1)], compile)).toBe('export default 2;');
    expect(compiled).toBe(2);
    expect(await readdir(dir)).toHaveLength(2);
  } finally {
    await rm(join(dir, '..'), { recursive: true, force: true });
  }
});
