/**
 * An .astro story that throws while it is drawn on the server does not stop the build: the other
 * stories are built, and the story that failed shows its error in the catalog.
 */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { requestKey, toRequest } from '../../../src/compile/frameworks/astro/key';
import { astroId } from '../../../src/compile/frameworks/astro/plugin';
import { buildStatic } from '../../../src/server/build/static';
import { init } from '../../../src/server/cli/init';

const repo = join(import.meta.dir, '../../..');
const made: string[] = [];
afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

const BROKEN = `---
throw new Error('no such author');
---

<p>never</p>
`;
const STORY = `import Broken from './Broken.astro';

export default { component: Broken };
export const Fails = {};
`;

test('one story that throws leaves the others built, and shows its error', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-astro-'));
  made.push(dir);
  await Bun.write(join(dir, 'package.json'), JSON.stringify({ dependencies: { astro: '*' } }));
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(repo, join(dir, 'node_modules/@soroe/soroe'), 'dir');
  await symlink(join(repo, 'node_modules/astro'), join(dir, 'node_modules/astro'), 'dir');
  const info = spyOn(console, 'log').mockImplementation(() => undefined);
  await init(dir);
  info.mockRestore();
  await Bun.write(join(dir, 'src/stories/Broken.astro'), BROKEN);
  await Bun.write(join(dir, 'src/stories/Broken.stories.ts'), STORY);

  const outDir = join(dir, 'out');
  const warned = spyOn(console, 'warn').mockImplementation(() => undefined);
  await buildStatic({ cwd: dir, outDir, quiet: true });
  const said = warned.mock.calls.flat().join('\n');
  warned.mockRestore();

  const read = async (file: string, args: Record<string, unknown>): Promise<unknown> => {
    const key = requestKey(toRequest(astroId(join(dir, 'src/stories', file)), args));
    return Bun.file(join(outDir, `astro/${key}.json`)).json();
  };
  expect(JSON.stringify(await read('Broken.astro', {}))).toMatch(
    /^\{"error":"[^"]*no such author/u,
  );
  expect(said).toContain('no such author');
  expect(said).toContain('Broken.astro');
  const keys: unknown = await Bun.file(join(outDir, 'astro/index.json')).json();
  expect(keys).toHaveLength(3);
}, 60_000);
