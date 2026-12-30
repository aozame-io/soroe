/**
 * Checks the Next.js, SvelteKit and Astro support against the frameworks themselves, in projects set
 * up the way real ones are (`mise run test:next`, `test:kit`, `test:astro`): copies the fixture to a
 * temporary folder, installs the packages below, and runs its stories in Chrome. Their `play`
 * functions look on the page for what the project's config promises.
 *
 * - tests/fixtures/next-project: an async `next.config.ts` wrapped by @next/mdx and next-intl,
 *   aliases from an extended tsconfig, Tailwind through PostCSS, Sass with `additionalData`,
 *   Styled JSX, fonts, images, a server component, a server action, `next/dynamic`, a `.mdx` file
 *   imported by a component, translations from a decorator.
 * - tests/fixtures/sveltekit-project: `vitePreprocess`, runes, snippets, `<style lang="scss">` with
 *   the `css` options of vite.config, Tailwind's Vite plugin, `define`, `kit.alias`, `$lib`,
 *   `$env/*`, the `$app/*` mocks, a `*.stories.svelte` file.
 * - tests/fixtures/astro-project: React, Vue and Svelte islands in one `.astro` file, named slots,
 *   `<style lang="scss">` with `define:vars`, a global stylesheet and Tailwind's Vite plugin from
 *   the `vite` part of astro.config, `define`, aliases of tsconfig, `astro:assets`,
 *   `astro:transitions`, `astro:components`, `Astro.self`, `.env`.
 *
 * Needs the network (npm). usage: bun scripts/projects/appProject.ts <next|sveltekit|astro>
 */
import { cp, mkdir, mkdtemp, rename, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const PROJECTS: Record<string, { fixture: string; packages: string[]; stories: number }> = {
  next: {
    fixture: 'next-project',
    stories: 9,
    packages: [
      'next@16.5.3',
      'react@19.3.1',
      'react-dom@19.3.1',
      '@next/mdx@16.5.3',
      '@mdx-js/loader@3.1.1',
      '@mdx-js/react@3.1.1',
      'next-intl@4.17.5',
      'sass@2.3.0',
      'tailwindcss@4.3.5',
      '@tailwindcss/postcss@4.3.5',
    ],
  },
  sveltekit: {
    fixture: 'sveltekit-project',
    stories: 3,
    packages: [
      '@sveltejs/kit@3.7.0',
      'svelte@5.63.0',
      '@sveltejs/vite-plugin-svelte@7.4.0',
      '@sveltejs/adapter-auto@10.0.0',
      'vite@8.4.6',
      'sass@2.3.0',
      'tailwindcss@4.3.5',
      '@tailwindcss/vite@4.3.5',
    ],
  },
  astro: {
    fixture: 'astro-project',
    stories: 8,
    packages: [
      'astro@7.5.3',
      '@astrojs/compiler@4.0.0',
      '@astrojs/react@7.1.11',
      '@astrojs/vue@7.1.7',
      '@astrojs/svelte@9.1.7',
      'react@19.3.1',
      'react-dom@19.3.1',
      'vue@3.5.48',
      'svelte@5.63.0',
      'sass@2.3.0',
      'tailwindcss@4.3.5',
      '@tailwindcss/vite@4.3.5',
    ],
  },
};

const repo = resolve(import.meta.dir, '../..');
const cli = join(repo, 'src/cli.ts');

async function run(cwd: string, args: string[]): Promise<{ code: number; output: string }> {
  const child = Bun.spawn([process.execPath, ...args], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    // Fonts of next/font/google are not fetched: the check must not hang on another host
    env: { ...process.env, SOROE_GOOGLE_FONTS: 'off', SOROE_COMPILE_CACHE: 'off' },
  });
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { code, output: out + err };
}

async function check(name: string, dir: string): Promise<string | undefined> {
  const project = PROJECTS[name];
  if (project === undefined) return `unknown project (one of: ${Object.keys(PROJECTS).join(', ')})`;
  await cp(join(repo, 'tests/fixtures', project.fixture), dir, { recursive: true });
  await rename(join(dir, 'env'), join(dir, '.env'));
  await Bun.write(join(dir, 'package.json'), '{ "private": true, "type": "module" }');
  const add = await run(dir, ['add', ...project.packages]);
  if (add.code !== 0) return add.output;
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(repo, join(dir, 'node_modules/@soroe/soroe'));
  const tested = await run(dir, [cli, 'test']);
  if (tested.code !== 0) return tested.output;
  // A story that is no longer found would pass by not running
  if (!tested.output.includes(`${String(project.stories)} passed, 0 failed`)) return tested.output;
  const outDir = join(dir, 'out');
  const built = await run(dir, [cli, 'build', '--out', outDir]);
  if (built.code !== 0) return built.output;
  // What .env keeps for the server must not reach the browser
  // oxlint-disable-next-line no-restricted-syntax -- 見つけたところで、残りのファイルを読まずに抜ける
  for await (const file of new Bun.Glob('**/*').scan({ cwd: outDir })) {
    const text = await Bun.file(join(outDir, file)).text();
    if (text.includes('do-not-ship')) return `${file} contains a private value of .env`;
  }
  return undefined;
}

const name = process.argv[2] ?? '';
const work = await mkdtemp(join(tmpdir(), `soroe-${name}-`));
try {
  const problem = await check(name, join(work, 'project'));
  console.error(problem === undefined ? `✓ ${name}` : `✗ ${name}\n${problem}`);
  if (problem !== undefined) process.exitCode = 1;
} finally {
  await rm(work, { recursive: true, force: true });
}
