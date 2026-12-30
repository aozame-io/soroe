import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, rmSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type ProjectWatcher, watchProject } from '../../src/server/dev/watchProject';

let root = '';
let watcher: ProjectWatcher | undefined;

afterEach(async () => {
  watcher?.close();
  await rm(root, { recursive: true, force: true });
});

/** Starts watching a fresh project; `seen` collects the reported paths. */
async function project(): Promise<Set<string>> {
  root = await mkdtemp(join(tmpdir(), 'soroe-watch-'));
  await mkdir(join(root, 'src/deep'), { recursive: true });
  await mkdir(join(root, 'node_modules/pkg'), { recursive: true });
  const seen = new Set<string>();
  watcher = await watchProject(
    root,
    (name) => name === 'node_modules',
    (f) => {
      seen.add(f);
    },
  );
  await settled(seen);
  return seen;
}

/**
 * Waits until the watcher reports new files. macOS still tells it about the folders made just before it
 * started, and writes that come in the same batch can get lost: once a later file is reported, that is over.
 */
async function settled(seen: Set<string>): Promise<void> {
  const reported = (folder: string): boolean =>
    [...seen].some((path) => path.startsWith(join(folder, 'probe-')));
  const probe = (name: string): Promise<unknown> =>
    Promise.all([writeFile(join(root, name), ''), writeFile(join(root, 'src', name), '')]);
  // oxlint-disable-next-line no-restricted-syntax -- ポーリングなので順番に待つ
  for (let i = 0; i < 100 && !(reported('') && reported('src')); i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await probe(`probe-${String(i)}`);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(20);
  }
  // those of the folders made before, too
  seen.clear();
}

/** Waits until `seen` has `path` (file events arrive asynchronously). */
async function until(seen: Set<string>, path: string): Promise<void> {
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- ポーリングなので順番に待つ
  for (let i = 0; i < 100 && !seen.has(path); i += 1) await Bun.sleep(10);
  expect(seen).toContain(path);
}

describe('watchProject', () => {
  test('reports files in folders and at the top, relative to the root, but not skipped folders', async () => {
    const seen = await project();
    await writeFile(join(root, 'node_modules/pkg/index.js'), '');
    await writeFile(join(root, 'src/deep/a.stories.ts'), '');
    await writeFile(join(root, 'soroe.config.ts'), '');
    await until(seen, join('src', 'deep', 'a.stories.ts'));
    await until(seen, 'soroe.config.ts');
    expect([...seen].some((f) => f.startsWith('node_modules'))).toBe(false);
  });

  test('watches folders created later, and stops watching removed ones', async () => {
    const seen = await project();
    await mkdir(join(root, 'stories'));
    await until(seen, 'stories');
    await Bun.sleep(30);
    await writeFile(join(root, 'stories/b.stories.ts'), '');
    await until(seen, join('stories', 'b.stories.ts'));

    await rm(join(root, 'src'), { recursive: true });
    await until(seen, 'src');
    // The event is reported before the watcher has looked at the folder: let it see that it is gone.
    // (Created before that, it counts as replaced, which the next test is about.)
    await Bun.sleep(20);
    // created again soon after (Bun reports one event for both): watched again
    await mkdir(join(root, 'src'));
    await Bun.sleep(100);
    await writeFile(join(root, 'src/c.stories.ts'), '');
    await until(seen, join('src', 'c.stories.ts'));
  });

  test('watches a folder again when it was replaced before the removal was noticed', async () => {
    const seen = await project();
    // in one tick: by the time the event is handled, the new folder is already there
    rmSync(join(root, 'src'), { recursive: true });
    mkdirSync(join(root, 'src'));
    await Bun.sleep(100);
    await writeFile(join(root, 'src/d.stories.ts'), '');
    await until(seen, join('src', 'd.stories.ts'));
  });
});
