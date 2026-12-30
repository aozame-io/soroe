/**
 * Checks the support for Vite projects against Vite and Vitest themselves (`mise run test:vite`):
 * copies tests/fixtures/vite-project to temporary folders, installs the versions below and this
 * soroe, packed as for npm, and runs the stories in Chrome. Their `play` functions look on the page
 * for what the aliases, plugins, `define`, `.env` files and CSS settings of vite.config.ts give. Then
 * the same stories run as tests of Vitest on Node.
 *
 * Needs the network (npm) and Node. The unit tests (tests/vite*.test.ts) use the repository's Vite.
 */
import { cp, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const VITEST = ['vitest@5.1.2', 'happy-dom@21.0.4'];
const REACT = [
  'react@19.3.1',
  'react-dom@19.3.1',
  '@iconify-json/lucide@1.2.169',
  '@svgr/core@8.1.0',
  '@svgr/plugin-jsx@8.1.0',
  '@tailwindcss/vite@4.3.5',
  'tailwindcss@4.3.5',
  'sass@2.3.0',
  'unplugin-auto-import@21.1.0',
  'unplugin-icons@24.0.1',
];
const VUE = [
  'vue@3.5.48',
  '@vitejs/plugin-vue@6.1.2',
  'sass@2.3.0',
  'unplugin-auto-import@21.1.0',
  'unplugin-vue-components@32.1.0',
];
const OLD_REACT = [...REACT, '@vitejs/plugin-react@4.7.0', 'vite-plugin-svgr@4.5.0'];

type Case = { name: string; fixture: 'react' | 'vue'; packages: string[]; vitest: boolean };
const CASES: Case[] = [
  {
    name: 'vite 8, react, vitest',
    fixture: 'react',
    packages: [
      'vite@8.4.6',
      '@vitejs/plugin-react@6.4.0',
      'vite-plugin-svgr@5.2.0',
      ...REACT,
      ...VITEST,
    ],
    vitest: true,
  },
  {
    name: 'vite 8, vue, vitest',
    fixture: 'vue',
    packages: ['vite@8.4.6', ...VUE, ...VITEST],
    vitest: true,
  },
  {
    name: 'vite 6, react',
    fixture: 'react',
    packages: ['vite@6.4.6', ...OLD_REACT],
    vitest: false,
  },
  {
    name: 'vite 5, react',
    fixture: 'react',
    packages: ['vite@5.4.21', ...OLD_REACT],
    vitest: false,
  },
];

const repo = resolve(import.meta.dir, '../..');
const work = await mkdtemp(join(tmpdir(), 'soroe-vite-'));

async function run(cwd: string, command: string[]): Promise<{ code: number; output: string }> {
  const child = Bun.spawn(command, { cwd, stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { code, output: `$ ${command.join(' ')}\n${out}${err}` };
}

async function pack(): Promise<string> {
  const packed = await run(repo, [process.execPath, 'pm', 'pack', '--destination', work]);
  const files = await readdir(work);
  const name = files.find((f) => f.endsWith('.tgz'));
  if (packed.code !== 0 || name === undefined) throw new Error(packed.output);
  return join(work, name);
}

/** What went wrong in one project; undefined when nothing did. */
async function check(at: Case, index: number, soroe: string): Promise<string | undefined> {
  const dir = join(work, String(index));
  await cp(join(repo, 'tests/fixtures/vite-project', at.fixture), dir, { recursive: true });
  const names = await readdir(dir);
  // Named without the dot in the repository, so that no tool reads them there
  await Promise.all(
    names.filter((n) => n.startsWith('env')).map((n) => rename(join(dir, n), join(dir, `.${n}`))),
  );
  await Bun.write(join(dir, 'package.json'), '{ "private": true, "type": "module" }');
  const commands = [
    [process.execPath, 'add', soroe, ...at.packages],
    [process.execPath, join(dir, 'node_modules/@soroe/soroe/src/cli.ts'), 'test'],
    ...(at.vitest ? [['node', join(dir, 'node_modules/vitest/vitest.mjs'), 'run']] : []),
  ];
  // oxlint-disable-next-line no-restricted-syntax -- 前のコマンドが済んでから次を動かす
  for (const command of commands) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const { code, output } = await run(dir, command);
    if (code !== 0) return output;
  }
  return undefined;
}

try {
  const soroe = await pack();
  const problems = await Promise.all(CASES.map((at, i) => check(at, i, soroe)));
  CASES.forEach(({ name }, i) => {
    const problem = problems[i];
    console.error(problem === undefined ? `✓ ${name}` : `✗ ${name}\n${problem}`);
  });
  if (problems.some((p) => p !== undefined)) process.exitCode = 1;
} finally {
  await rm(work, { recursive: true, force: true });
}
