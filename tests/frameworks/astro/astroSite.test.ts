/**
 * What an Astro site has around its components, in the catalog: the `vite` part of astro.config,
 * `<style lang="scss">`, Vue and Svelte islands inside an `.astro` file, the `astro:*` modules, and
 * the stylesheets a frontmatter imports. The whole of it runs in a real project with
 * `mise run test:astro` (scripts/projects/appProject.ts).
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { astro } from '../../../src/compile/frameworks/astro';
import {
  compileAstro,
  css,
  mtimes,
  serverHooks,
} from '../../../src/compile/frameworks/astro/compile';
import {
  compileSvelteIsland,
  compileVueIsland,
} from '../../../src/compile/frameworks/astro/islands';
import { pageImports, standIn } from '../../../src/compile/frameworks/astro/plugin';
import {
  definedNames,
  hasSiteVite,
  siteVite,
  withSiteVite,
} from '../../../src/compile/frameworks/astro/siteConfig';

const parts = join(import.meta.dir, '../../fixtures/astro-parts');
const dirs: string[] = [];
const site = async (config?: string): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-astro-site-'));
  dirs.push(dir);
  if (config !== undefined) await Bun.write(join(dir, 'astro.config.mjs'), config);
  return dir;
};
afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('the vite part of astro.config', () => {
  test('is read, and goes under the config for the catalog', async () => {
    const root = await site(
      `export default { vite: { plugins: [{ name: 'a' }], define: { __BUILD__: '"b42"', 'process.env.X': '1' }, css: { devSourcemap: true } } };`,
    );
    expect(hasSiteVite(root)).toBe(true);
    const vite = await siteVite(root);
    const merged = withSiteVite({ plugins: [{ name: 'b' }], define: { __OWN__: '1' } }, vite);
    expect(merged['plugins']).toEqual([{ name: 'a' }, { name: 'b' }]);
    expect(merged['define']).toEqual({ __BUILD__: '"b42"', 'process.env.X': '1', __OWN__: '1' });
    expect(merged['css']).toEqual({ devSourcemap: true });
    // Only whole names can be declared in a module of the server
    expect(definedNames(vite)).toBe('const __BUILD__ = "b42";');
    expect(definedNames({ define: { __N__: 3 } })).toBe('const __N__ = 3;');
  });

  test('the preset hands it to the catalog as viteFinal', async () => {
    const config = astro({ root: parts });
    expect(
      await config.viteFinal?.({ define: { __OWN__: '1' } }, { configType: 'PRODUCTION' }),
    ).toEqual({
      plugins: [],
      define: { __BUILD__: '"b42"', __OWN__: '1' },
      css: {},
      resolve: {},
    });
    expect(astro({ root: await site() }).viteFinal).toBeUndefined();
  });

  test('a site without one does not load Vite', async () => {
    expect(hasSiteVite(await site('export default { integrations: [] };'))).toBe(false);
    const none = await site();
    expect(hasSiteVite(none)).toBe(false);
    expect(await siteVite(none)).toEqual({});
  });

  test('a config that cannot be read is left out', async () => {
    const root = await site(`import 'no-such-package-for-soroe';\nexport default { vite: {} };`);
    expect(await siteVite(root)).toEqual({});
  });
});

describe('.astro files on the server', () => {
  test('<style lang="scss"> is compiled, and define is declared', async () => {
    // In the repository, so that Sass is found from the file as in a project
    const file = join(parts, 'Scss.astro');
    const code = await compileAstro(file, parts);
    expect(code).toStartWith('const __BUILD__ = "b42";');
    expect(code).toContain(`[Symbol.for('soroe.astro.file')] = ${JSON.stringify(file)}`);
    const style = (css.get(file) ?? []).join('\n');
    expect(style).toContain('padding:12px');
    expect(style).toMatch(/\.title:where\(\.astro-\w+\):hover/u);
    expect(style).not.toContain('$pad');
  });

  test('a style that does not compile is an error with the file', async () => {
    const failed = compileAstro(join(parts, 'Broken.astro'), parts);
    await expect(failed).rejects.toThrow('Broken.astro');
    await expect(failed).rejects.toThrow('$missing');
  });
});

describe('what the server does with the files it imports', () => {
  const hooks = serverHooks(parts);
  const resolved = (spec: string): unknown =>
    hooks.resolve.find(([filter]) => filter.test(spec))?.[1](spec);
  const loaded = (path: string, namespace?: string): unknown =>
    hooks.load.find(([filter, ns]) => ns === namespace && filter.test(path))?.[2](path);
  const contents = async (path: string, namespace?: string): Promise<string> => {
    const hook = hooks.load.find(([filter, ns]) => ns === namespace && filter.test(path))?.[2];
    const result = await hook?.(path);
    return result?.contents ?? '';
  };

  test('astro:* modules that work without a site are given as Astro writes them', async () => {
    expect(resolved('astro:assets')).toEqual({
      path: join(import.meta.dir, '../../../src/compile/frameworks/astro/mocks/assets.ts'),
    });
    expect(resolved('astro:transitions')).toEqual({
      path: 'astro:transitions',
      namespace: 'soroe-astro-module',
    });
    expect(loaded('astro:transitions', 'soroe-astro-module')).toMatchObject({ resolveDir: parts });
    expect(await contents('astro:transitions', 'soroe-astro-module')).toContain('ClientRouter');
    expect(await contents('astro:components', 'soroe-astro-module')).toBe(
      'export * from "astro/components";',
    );
  });

  test('those that need a whole site say so', () => {
    expect(() => resolved('astro:content')).toThrow('"astro:content" needs the whole Astro site');
  });

  test('the app entrypoint of an integration is empty', () => {
    const spec = 'virtual:astro:app-entrypoint';
    expect(resolved(spec)).toEqual({ path: spec, namespace: 'soroe-astro-none' });
    expect(loaded(spec, 'soroe-astro-none')).toEqual({
      contents: 'export default undefined;',
      loader: 'js',
    });
  });

  test('.astro, .vue and .svelte files are compiled and remembered', async () => {
    const page = join(parts, 'Scss.astro');
    expect(await loaded(page)).toMatchObject({ loader: 'ts', resolveDir: parts });
    // oxlint-disable-next-line no-restricted-syntax -- `css` と `mtimes` は `contents` が終わってから見る
    for (const name of ['Counter.vue', 'Counter.svelte']) {
      const file = join(parts, name);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(await contents(file)).toContain('counter');
      expect(css.get(file)?.join('')).toContain('-counter');
      expect(mtimes.get(file)).toBe(Bun.file(file).lastModified);
    }
    expect(mtimes.has(page)).toBe(true);
  });

  test('a stylesheet of the project is for the browser; one of a package is left alone', () => {
    expect(loaded(join(parts, 'global.css'))).toEqual({ contents: '', loader: 'js' });
    expect(loaded(join(parts, 'node_modules/pkg/theme.scss'))).toBeUndefined();
    expect(loaded('/elsewhere/global.css')).toBeUndefined();
  });
});

describe('islands inside an .astro file', () => {
  test('a Vue component with <script setup> becomes a server module', async () => {
    const island = await compileVueIsland(join(parts, 'Counter.vue'));
    expect(island.loader).toBe('ts');
    expect(island.code).toContain('ssrRender');
    expect(island.code).toContain('export default _sfc_main;');
    expect(island.code).toMatch(/__scopeId = "data-v-\w+"/u);
    expect(island.css.join('')).toMatch(/\.vue-counter\[data-v-\w+\]/u);
  });

  test('a Vue component with an options object too', async () => {
    const island = await compileVueIsland(join(parts, 'Options.vue'));
    expect(island.loader).toBe('js');
    expect(island.code).toContain('_sfc_main.ssrRender = ssrRender;');
    expect(island.css).toEqual([]);
  });

  test('a Svelte component becomes a server module', async () => {
    const island = await compileSvelteIsland(join(parts, 'Counter.svelte'));
    expect(island.code).toContain('svelte/internal/server');
    expect(island.css.join('')).toContain('.svelte-counter');
  });
});

describe('what the frontmatter imports for the page', () => {
  test('stylesheets and the project’s .astro files', () => {
    const source = [
      '---',
      `import '../styles/global.css';`,
      `import "~/styles/theme.scss";`,
      `import Badge from './Badge.astro';`,
      `import { Code } from 'astro:components';`,
      `import Shared from '@acme/ui/Shared.astro';`,
      `import { format } from '../lib/format';`,
      `import type { Props } from './types';`,
      '---',
      '<Badge />',
    ].join('\n');
    expect(pageImports(source)).toEqual([
      '../styles/global.css',
      '~/styles/theme.scss',
      './Badge.astro',
    ]);
  });

  test('the stand-in imports them, counts its runs, and names the file', () => {
    const file = join(process.cwd(), 'src/Card.astro');
    const code = standIn(file, `---\nimport '../global.css';\n---\n<p />`);
    const [first, count, last] = code.split('\n');
    expect(first).toBe('import "../global.css";');
    expect(count).toContain('Symbol.for("soroe.astro.saves")');
    expect(last).toStartWith(
      'export default {"__soroeAstro":true,"id":"src/Card.astro","name":"Card","hash":"',
    );
    expect(standIn(file, '<p>other</p>').split('\n').at(-1)).not.toBe(last);
  });

  test('none without a frontmatter, or with one that cannot be read', () => {
    expect(pageImports('<p>hi</p>')).toEqual([]);
    expect(pageImports('---\nimport {{{ from\n---\n<p />')).toEqual([]);
  });
});
