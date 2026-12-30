/** A `.vue` or `.svelte` file that no plugin compiles: the build says which plugin is missing. */
import { afterAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../../src/server/build/static';

const repo = join(import.meta.dir, '../..');
const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

async function project(renderer: string, file: string, bunfig?: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-uncompiled-'));
  made.push(dir);
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(repo, join(dir, 'node_modules/@soroe/soroe'), 'dir');
  await symlink(join(repo, 'node_modules', renderer), join(dir, 'node_modules', renderer), 'dir');
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default { renderer: '${renderer}', stories: ['src/**/*.stories.ts'] };\n`,
  );
  await Bun.write(join(dir, `src/${file}`), '<button>Save</button>\n');
  await Bun.write(
    join(dir, 'src/Button.stories.ts'),
    `import Button from './${file}';\nexport default { component: Button };\nexport const Basic = {};\n`,
  );
  if (bunfig !== undefined) await Bun.write(join(dir, 'bunfig.toml'), bunfig);
  return dir;
}

const build = async (dir: string): Promise<unknown> =>
  buildStatic({ cwd: dir, outDir: join(dir, 'out'), quiet: true });

/** The message the build fails with, or `undefined` when it passes. */
async function failure(dir: string): Promise<string | undefined> {
  try {
    await build(dir);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

test.each([
  ['vue', 'Button.vue', '@soroe/soroe/plugins/vue'],
  ['svelte', 'Button.svelte', '@soroe/soroe/plugins/svelte'],
])('a %s project without the plugin: the build names it', async (renderer, file, plugin) => {
  const dir = await project(renderer, file);
  const message = await failure(dir);
  expect(message).toContain(`src/${file}`);
  expect(message).toContain(`plugins = ["${plugin}"]`);
  expect(message).toContain('bunfig.toml');
});

test('with the plugin, the same project builds', async () => {
  const dir = await project(
    'svelte',
    'Button.svelte',
    '[serve.static]\nplugins = ["@soroe/soroe/plugins/svelte"]\n',
  );
  await build(dir);
  expect(await Bun.file(join(dir, 'out/index.json')).exists()).toBe(true);
});
