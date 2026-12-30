/**
 * `soroe init` in a project of each renderer: the example story it writes draws a real button in a
 * browser, with what the project already has installed.
 */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { init } from '../../src/server/cli/init';
import { runTests } from '../../src/server/runner/runner';

const repo = join(import.meta.dir, '../..');
const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

/**
 * The name of the project folder: a space, quotes and what means something in a URL or a regular
 * expression. Its path is written into generated code (entries, plugins, compiled files), where a
 * path used raw broke builds three times. Windows allows no `"` in a name.
 */
const NO_QUOTE = "a b'c#d (e)+[f]";
const AWKWARD = process.platform === 'win32' ? NO_QUOTE : `a b'c"d#e (f)+[g]`;

/**
 * A project folder whose `node_modules` has Soroe and `deps`, as after an install. `named` are in
 * its `package.json` only: Soroe's presets stand in for the framework, and never load it.
 */
async function project(deps: string[], named: string[] = []): Promise<string> {
  const base = await mkdtemp(join(tmpdir(), 'soroe-init-'));
  made.push(base);
  // @astrojs/compiler writes the file's path between `"` as it is: no `"` there (Astro itself breaks too)
  const dir = join(base, deps.includes('astro') ? NO_QUOTE : AWKWARD);
  await mkdir(dir);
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
  ['Next.js', ['react', 'react-dom'], ['next'], '...nextjs({ root: import.meta.dirname })'],
  ['Nuxt', ['vue'], ['nuxt'], '...nuxt()'],
  ['SvelteKit', ['svelte'], ['@sveltejs/kit'], '...sveltekit()'],
  ['Astro', ['astro'], [], '...astro({ root: import.meta.dirname })'],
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
    // The helpers that `@soroe/soroe` itself exports are the old ones (docs/api/index.md)
    const sources = await Promise.all(
      written.map((name) => Bun.file(join(dir, 'src/stories', name)).text()),
    );
    expect(sources.join('\n')).not.toMatch(/import \{.*\} from '@soroe\/soroe'/u);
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
