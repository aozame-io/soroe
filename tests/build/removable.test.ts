import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { assertRemovable } from '../../src/server/build/removable';
import { buildStatic } from '../../src/server/build/static';

test('a folder that holds the project is never emptied', () => {
  const keep = ['/work/app/catalog'];
  ['/work/app/catalog', '/work/app/catalog/', '/work/app', '/work', '/'].forEach((dir) => {
    expect(() => assertRemovable(dir, keep, '`outDir`')).toThrow('holds the project');
  });
  ['/work/app/catalog/out', '/work/app/catalog-static', '/work/app/cat', '/tmp/out'].forEach(
    (dir) => {
      expect(() => assertRemovable(dir, keep, '`outDir`')).not.toThrow();
    },
  );
});

test('build refuses the project itself as its output folder and deletes nothing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-out-'));
  try {
    const story = join(dir, 'app/src/A.stories.ts');
    await Bun.write(story, 'export default {};\nexport const One = {};\n');
    const build = (outDir: string): Promise<unknown> =>
      buildStatic({ cwd: join(dir, 'app'), renderer: 'vanilla', outDir, quiet: true });
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ、消えていないかを見る
    for (const outDir of ['.', '..', join(dir, 'app')])
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await expect(build(outDir)).rejects.toThrow('holds the project');
    expect(await Bun.file(story).exists()).toBe(true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
