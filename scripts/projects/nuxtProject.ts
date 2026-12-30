/**
 * Checks the Nuxt support against Nuxt itself (`mise run test:nuxt`): copies
 * tests/fixtures/nuxt-project to a temporary folder, installs each Nuxt version below, and runs its
 * stories in Chrome. Their `play` functions look for the project's config, layer, module, plugin
 * and auto-imports on the page.
 *
 * Needs the network (npm). The unit tests (tests/frameworks/nuxt/nuxtProject.test.ts) use a stand-in for Nuxt.
 *
 * usage: bun scripts/projects/nuxtProject.ts [nuxt version...]
 */
import { cp, mkdir, mkdtemp, rename, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const VERSIONS = ['4.7.1', '3.21.11'];
const PACKAGES = ['vue@3.5.48', 'pinia@4.1.1', '@pinia/nuxt@1.0.4', 'sass@2.3.0'];

const repo = resolve(import.meta.dir, '../..');
const work = await mkdtemp(join(tmpdir(), 'soroe-nuxt-'));

async function run(cwd: string, args: string[]): Promise<{ code: number; output: string }> {
  const child = Bun.spawn([process.execPath, ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { code, output: out + err };
}

async function check(version: string): Promise<string | undefined> {
  const dir = join(work, version);
  await cp(join(repo, 'tests/fixtures/nuxt-project'), dir, { recursive: true });
  await rename(join(dir, 'env'), join(dir, '.env'));
  await Bun.write(join(dir, 'package.json'), '{ "private": true, "type": "module" }');
  const add = await run(dir, ['add', `nuxt@${version}`, ...PACKAGES]);
  if (add.code !== 0) return add.output;
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(repo, join(dir, 'node_modules/@soroe/soroe'));
  const cli = join(repo, 'src/cli.ts');
  const tested = await run(dir, [cli, 'test']);
  if (tested.code !== 0) return tested.output;
  // The private half of runtimeConfig must not reach the browser
  const outDir = join(dir, 'out');
  const built = await run(dir, [cli, 'build', '--out', outDir]);
  if (built.code !== 0) return built.output;
  // oxlint-disable-next-line no-restricted-syntax -- 見つけたところで、残りのファイルを読まずに抜ける
  for await (const name of new Bun.Glob('**/*').scan({ cwd: outDir })) {
    const text = await Bun.file(join(outDir, name)).text();
    if (text.includes('do-not-ship')) return `${name} contains a private runtimeConfig value`;
  }
  return undefined;
}

const versions = process.argv.length > 2 ? process.argv.slice(2) : VERSIONS;
try {
  const problems = await Promise.all(versions.map((v) => check(v)));
  versions.forEach((version, i) => {
    const problem = problems[i];
    console.error(problem === undefined ? `✓ nuxt ${version}` : `✗ nuxt ${version}\n${problem}`);
  });
  if (problems.some((p) => p !== undefined)) process.exitCode = 1;
} finally {
  await rm(work, { recursive: true, force: true });
}
