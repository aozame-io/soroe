/**
 * `soroe init` in a project of each renderer: the example story it writes draws a real button in a
 * browser, with what the project already has installed.
 */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { init } from '../../src/cli/init';
import { runTests } from '../../src/runner/runner';

const repo = join(import.meta.dir, '../..');
const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

/**
 * A project folder whose `node_modules` has Soroe and `deps`, as after an install. `named` are in
 * its `package.json` only: Soroe's presets stand in for the framework, and never load it.
 */
async function project(deps: string[], named: string[] = []): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-init-'));
  made.push(dir);
  await Bun.write(
    join(dir, 'package.json'),
    JSON.stringify({ dependencies: Object.fromEntries([...deps, ...named].map((d) => [d, '*'])) }),
  );
  const links = [['@soroe/soroe', repo], ...deps.map((d) => [d, join(repo, 'node_modules', d)])];
  await Promise.all(
    links.map(async ([name = '', target = '']) => {
      await mkdir(join(dir, 'node_modules', name, '..'), { recursive: true });
      await symlink(target, join(dir, 'node_modules', name), 'dir');
    }),
  );
  return dir;
}

/** Appended to the example: fails unless the canvas has a button element that says "Button". */
const CHECK = `
Primary.play = async ({ canvasElement }) => {
  const button = canvasElement.querySelector('button');
  if (button === null) throw new Error('no <button> element: ' + canvasElement.innerHTML);
  if (button.textContent.trim() !== 'Button') throw new Error('text: ' + button.textContent);
};
`;

const PROJECTS: [name: string, deps: string[], named: string[], config: string][] = [
  ['React', ['react', 'react-dom'], [], "renderer: 'react'"],
  ['Preact', ['preact'], [], "renderer: 'preact'"],
  ['Vue', ['vue'], [], "renderer: 'vue'"],
  ['Svelte', ['svelte'], [], "renderer: 'svelte'"],
  ['Lit', ['lit'], [], "renderer: 'lit'"],
  ['hono', ['hono'], [], "renderer: 'hono'"],
  [
    'Angular',
    ['@angular/core', '@angular/common', '@angular/compiler', '@angular/platform-browser'],
    [],
    "renderer: 'angular'",
  ],
  ['plain HTML', [], [], "renderer: 'vanilla'"],
  ['Next.js', ['react', 'react-dom'], ['next'], '...nextjs({ root: import.meta.dir })'],
  ['Nuxt', ['vue'], ['nuxt'], '...nuxt()'],
  ['SvelteKit', ['svelte'], ['@sveltejs/kit'], '...sveltekit()'],
  ['Astro', ['astro'], [], '...astro({ root: import.meta.dir })'],
  ['Astro with React', ['astro', 'react', 'react-dom'], [], "astro({ islands: 'react', root"],
];

test.each(PROJECTS)(
  'the example of a %s project draws a button',
  async (_, deps, named, config) => {
    const dir = await project(deps, named);
    const info = spyOn(console, 'log').mockImplementation(() => undefined);
    await init(dir);
    info.mockRestore();
    expect(await Bun.file(join(dir, 'soroe.config.ts')).text()).toContain(config);
    const written = await readdir(join(dir, 'src/stories'));
    const stories = written.filter((f) => f.includes('.stories.'));
    expect(stories).toHaveLength(1);
    const file = Bun.file(join(dir, 'src/stories', stories[0] ?? ''));
    await Bun.write(file, (await file.text()) + CHECK);

    const summary = await runTests({ cwd: dir, quiet: true });
    expect(summary.results.map((r) => `${r.id} ${r.status} ${r.error ?? ''}`)).toEqual([
      'example-button--primary passed ',
      'example-button--secondary passed ',
    ]);
  },
  60_000,
);
