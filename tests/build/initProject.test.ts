/** What `soroe init` decides from the project: the bunfig.toml it writes or asks for, and the command it names. */
import { afterAll, beforeEach, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { init } from '../../src/server/cli/init';
import { runCommand } from '../../src/server/cli/initProject';
import { loadConfig } from '../../src/server/config/config';

const made: string[] = [];
const out: string[] = [];
spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
  out.push(args.join(' '));
});
spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
  out.push(args.join(' '));
});

beforeEach(() => {
  out.length = 0;
});

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

async function project(deps: string[], files: Record<string, string> = {}): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-init-'));
  made.push(dir);
  const all = {
    'package.json': JSON.stringify({ dependencies: Object.fromEntries(deps.map((d) => [d, '*'])) }),
    ...files,
  };
  await Promise.all(
    Object.entries(all).map(async ([rel, text]) => Bun.write(join(dir, rel), text)),
  );
  return dir;
}

const read = async (dir: string, rel: string): Promise<string | undefined> => {
  const file = Bun.file(join(dir, rel));
  return (await file.exists()) ? file.text() : undefined;
};

test('a Vue project gets a bunfig.toml with the plugin, and stories of .svelte files are found in a Svelte one', async () => {
  const vue = await project(['vue']);
  await init(vue);
  expect(await read(vue, 'bunfig.toml')).toBe(
    '[serve.static]\nplugins = ["@soroe/soroe/plugins/vue"]\n',
  );
  const svelte = await project(['svelte']);
  await init(svelte);
  expect(await read(svelte, 'bunfig.toml')).toContain('"@soroe/soroe/plugins/svelte"');
  expect(await read(svelte, 'soroe.config.ts')).toContain('*.stories.{ts,tsx,js,jsx,svelte}');
});

test('a bunfig.toml of the project is left as it is, and the reader is told what to add', async () => {
  const own = '[test]\npreload = ["./setup.ts"]\n';
  const dir = await project(['vue'], { 'bunfig.toml': own });
  await init(dir);
  expect(await read(dir, 'bunfig.toml')).toBe(own);
  expect(out.join('\n')).toContain('plugins = ["@soroe/soroe/plugins/vue"]');

  out.length = 0;
  const ready = await project(['vue'], {
    'bunfig.toml': '[serve.static]\nplugins = ["@soroe/soroe/plugins/vue"]\n',
  });
  // the plugin it names is looked up, as in a project where Soroe is installed
  await mkdir(join(ready, 'node_modules/@soroe'), { recursive: true });
  await symlink(join(import.meta.dir, '../..'), join(ready, 'node_modules/@soroe/soroe'), 'dir');
  await init(ready);
  expect(out.join('\n')).not.toContain('bunfig.toml');
});

test('no bunfig.toml where the Vite config has the plugin, or the renderer needs none', async () => {
  const vite = await project(['vue'], {
    'vite.config.ts':
      "import vue from '@vitejs/plugin-vue';\nexport default { plugins: [vue()] };\n",
  });
  await init(vite);
  expect(await read(vite, 'bunfig.toml')).toBeUndefined();
  const react = await project(['react', 'react-dom']);
  await init(react);
  expect(await read(react, 'bunfig.toml')).toBeUndefined();
});

test('a Next.js project gets the preset, its plugin and the public env names', async () => {
  const dir = await project(['next', 'react', 'react-dom']);
  await init(dir);
  expect(await read(dir, 'soroe.config.ts')).toContain(
    "import { nextjs } from '@soroe/soroe/nextjs';",
  );
  const bunfig = await read(dir, 'bunfig.toml');
  expect(bunfig).toContain('plugins = ["@soroe/soroe/nextjs/plugin"]');
  expect(bunfig).toContain('env = "NEXT_PUBLIC_*"');
});

test('a welcome page comes first in a new catalog, then components, pages and the rest', async () => {
  const dir = await project(['react', 'react-dom'], {
    'docs/Welcome.md': '---\ntitle: Welcome\n---\n# Hello\n',
    'src/A.stories.ts': "export default { title: 'Pages/Home' };\nexport const Default = {};\n",
    'src/B.stories.ts':
      "export default { title: 'Components/Card' };\nexport const Default = {};\n",
  });
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(join(import.meta.dir, '../..'), join(dir, 'node_modules/@soroe/soroe'), 'dir');
  await init(dir);
  const { index } = await buildIndex(await loadConfig(dir));
  const titles = new Set(Object.values(index.entries).map((entry) => entry.title));
  expect([...titles]).toEqual(['Welcome', 'Components/Card', 'Pages/Home', 'Example/Button']);
});

test('the command to run next is the one of the package manager that ran init', () => {
  expect(runCommand(undefined)).toBe('bunx soroe dev');
  expect(runCommand('bun/1.5.0 npm/? node/v24.3.0 linux x64')).toBe('bunx soroe dev');
  expect(runCommand('npm/11.4.2 node/v24.3.0 linux x64 workspaces/false')).toBe('npx soroe dev');
  expect(runCommand('pnpm/10.12.1 npm/? node/v24.3.0 linux x64')).toBe('pnpm exec soroe dev');
  expect(runCommand('yarn/4.9.2 npm/? node/v24.3.0 linux x64')).toBe('yarn soroe dev');
});
