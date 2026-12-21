import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { PluginBuilder } from 'bun';

import { loadConfig } from '../src/config';
import { astro } from '../src/frameworks/astro';
import { isAstroStub, requestKey, stableJson, toRequest } from '../src/frameworks/astro/key';
import { astroId } from '../src/frameworks/astro/plugin';
import { astroHandler, usesAstro } from '../src/frameworks/astro/server';
import { parseEnv, publicEnv } from '../src/frameworks/env';
import { nextjs } from '../src/frameworks/nextjs';
import { googleFontsUrl } from '../src/frameworks/nextjs/mocks/font';
import { formatHref } from '../src/frameworks/nextjs/mocks/state';
import { familyOf, googleFontImports, localFontPaths } from '../src/frameworks/nextjs/plugin';
import { nuxt } from '../src/frameworks/nuxt';
import {
  buildTable,
  componentName,
  injectIntoModule,
  injectIntoSfc,
  isAppModule,
  srcDirOf,
} from '../src/frameworks/nuxt/autoImports';
import { sveltekit } from '../src/frameworks/sveltekit';
import { compileCssModule, setupCssModules } from '../src/plugins/cssModules';
import { buildStatic } from '../src/static';
import { entryIds, readJson } from './helpers';

const examples = join(import.meta.dir, '../examples');
const outRoot = await mkdtemp(join(tmpdir(), 'wc-meta-'));
afterAll(() => rm(outRoot, { recursive: true, force: true }));

describe('presets', () => {
  test('nextjs: renderer, stories and NEXT_PUBLIC_* from .env', () => {
    const config = nextjs({ root: join(examples, 'nextjs') });
    expect(config.renderer).toBe(resolve(import.meta.dir, '../src/frameworks/nextjs/renderer.tsx'));
    expect(config.define).toEqual({ 'process.env.NEXT_PUBLIC_SITE_NAME': '"Acme Store"' });
  });

  test('astro picks the island renderer', () => {
    expect(astro({ islands: 'vue' }).renderer).toEndWith('astro/renderers/vue.ts');
    expect(astro().renderer).toEndWith('astro/renderers/vanilla.ts');
    // PUBLIC_* become import.meta.env.PUBLIC_* like Vite does
    expect(astro({ root: join(examples, 'sveltekit') }).define).toEqual({
      'import.meta.env.PUBLIC_SUPPORT_EMAIL': '"support@example.com"',
    });
  });

  test('nuxt and sveltekit', () => {
    expect(nuxt().renderer).toEndWith('nuxt/renderer.ts');
    expect(sveltekit().stories?.[0]).toEqual({
      directory: 'src/lib',
      files: '**/*.stories.{ts,js}',
    });
  });
});

describe('.env', () => {
  test('parses quotes, export and comments', () => {
    expect(parseEnv('A=1\nexport B="two words"\n# c\nC=x # note\nD=\'q\'\nbad line')).toEqual({
      A: '1',
      B: 'two words',
      C: 'x',
      D: 'q',
    });
  });

  test('only variables with the prefix are inlined', () => {
    const define = publicEnv(join(examples, 'sveltekit'), 'PUBLIC_', (k) => k);
    expect(define).toEqual({ PUBLIC_SUPPORT_EMAIL: '"support@example.com"' });
  });
});

describe('next.js', () => {
  test('font imports are read from the importing file', () => {
    const src = `import { Inter, Roboto_Mono as Mono } from 'next/font/google';\nimport localFont from 'next/font/local';\nconst f = localFont({ src: [{ path: './fonts/a.woff2' }, { path: '../b.ttf' }] });\nconst x = './not-a-font.png';`;
    expect(googleFontImports(src)).toEqual(['Inter', 'Roboto_Mono']);
    expect(localFontPaths(src)).toEqual(['./fonts/a.woff2', '../b.ttf']);
    expect(familyOf('Roboto_Mono')).toBe('Roboto Mono');
  });

  test('Google Fonts URL', () => {
    expect(googleFontsUrl('Noto Sans JP', { weight: ['400', '700'] })).toBe(
      'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap',
    );
    expect(googleFontsUrl('Inter', { weight: '400', style: ['italic'], display: 'block' })).toBe(
      'https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;1,400&display=block',
    );
    expect(googleFontsUrl('Inter', { style: 'italic' })).toBe(
      'https://fonts.googleapis.com/css2?family=Inter:ital@0;1&display=swap',
    );
  });

  test('href objects are formatted like Next.js', () => {
    expect(formatHref('/a')).toBe('/a');
    expect(formatHref({ pathname: '/p', query: { q: 'x', t: ['1', '2'] }, hash: 'top' })).toBe(
      '/p?q=x&t=1&t=2#top',
    );
  });

  test('the example builds: CSS Modules, Tailwind and env are bundled', async () => {
    const outDir = join(outRoot, 'nextjs');
    const res = await buildStatic({ cwd: join(examples, 'nextjs'), outDir, quiet: true });
    const files = await Promise.all(res.files.map(async (f) => Bun.file(join(outDir, f)).text()));
    const all = files.join('\n');
    expect(all).toContain('Acme Store');
    expect(all).toContain('.bg-brand');
    expect(all).toMatch(/\.header_[\w-]+/u);
    expect(all).not.toMatch(/from\s*["']next\/navigation["']/u); // the import was swapped for the mock
  });

  test('CSS Modules for the dev server: class map plus injected CSS', async () => {
    const code = await compileCssModule(
      join(examples, 'nextjs/src/components/SiteHeader.module.css'),
    );
    expect(code).toMatch(/header: "header_[\w-]+"/u);
    expect(code).toContain('data-css-module');
  });

  test('the CSS Modules loader is registered only for the dev server', async () => {
    const loaders: ((a: { path: string }) => Promise<{ contents: string }>)[] = [];
    const builder = (config: object): PluginBuilder =>
      ({
        config,
        onLoad: (_: unknown, fn: (a: { path: string }) => Promise<{ contents: string }>) => {
          loaders.push(fn);
        },
      }) as unknown as PluginBuilder;
    setupCssModules(builder({ entrypoints: ['a.ts'] }));
    expect(loaders).toHaveLength(0);
    setupCssModules(builder({}));
    const [load] = loaders;
    const out = await load?.({
      path: join(examples, 'nextjs/src/components/SiteHeader.module.css'),
    });
    expect(out?.contents).toContain('data-css-module');
  });
});

describe('astro', () => {
  test('requests are keyed by stable JSON without functions', () => {
    const a = toRequest('src/A.astro', {
      b: 1,
      a: 'x',
      onClick: () => undefined,
      slots: { default: '<p>' },
    });
    const b = toRequest('src/A.astro', { a: 'x', b: 1, slots: { default: '<p>' } });
    expect(stableJson({ z: [1, undefined], a: { y: 2, x: 1 } })).toBe(
      '{"a":{"x":1,"y":2},"z":[1,null]}',
    );
    expect(a).toEqual({ id: 'src/A.astro', props: { a: 'x', b: 1 }, slots: { default: '<p>' } });
    expect(requestKey(a)).toBe(requestKey(b));
    expect(requestKey(a)).toMatch(/^[0-9a-f]{8}$/u);
    expect(isAstroStub({ __webCatalogAstro: true, id: 'x', name: 'X' })).toBe(true);
    expect(isAstroStub({ id: 'x' })).toBe(false);
  });

  test('the static build prerenders each story with its initial args', async () => {
    const outDir = join(outRoot, 'astro');
    await buildStatic({ cwd: join(examples, 'astro'), outDir, quiet: true });
    const keys = await readJson(join(outDir, 'astro/index.json'));
    expect(Array.isArray(keys) ? keys.length : 0).toBe(6);
    const req = toRequest(astroId(join(examples, 'astro/src/components/Callout.astro')), {
      title: '注意',
      tone: 'warning',
      slots: { default: '<p>メンテナンスは <strong>12 月 24 日</strong> です。</p>' },
    });
    const result = await readJson(join(outDir, `astro/${requestKey(req)}.json`));
    expect(JSON.stringify(result)).toContain('callout warning astro-');
    // the React island inside an .astro file is server-rendered by @astrojs/react
    const html = await Promise.all(
      (Array.isArray(keys) ? keys : []).map(async (k) =>
        Bun.file(join(outDir, `astro/${String(k)}.json`)).text(),
      ),
    );
    expect(html.join('\n')).toMatch(/いいね (?:<!-- -->)?12/u);
  });

  test('the dev endpoint renders any args, and only for projects that use the plugin', async () => {
    const config = await loadConfig(join(examples, 'astro'));
    expect(usesAstro(config)).toBe(true);
    const handle = astroHandler(() => config);
    const body = toRequest(astroId(join(examples, 'astro/src/components/Callout.astro')), {
      title: 'Hi',
      tone: 'danger',
    });
    const res = await handle(
      new Request('http://x/', { method: 'POST', body: JSON.stringify(body) }),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('本文がありません');
    const get = await handle(new Request('http://x/'));
    expect(get.status).toBe(405);
    const bad = { ...body, id: '../../package.json' };
    const denied = await handle(
      new Request('http://x/', { method: 'POST', body: JSON.stringify(bad) }),
    );
    expect(denied.status).toBe(500);
    const other = await loadConfig(join(examples, 'react'));
    const missing = await astroHandler(() => other)(new Request('http://x/'));
    expect(missing.status).toBe(404);
  });
});

describe('nuxt auto-imports', () => {
  const root = join(examples, 'nuxt');

  test('component names follow Nuxt', () => {
    expect(componentName('/c', '/c/base/BaseButton.vue')).toBe('BaseButton');
    expect(componentName('/c', '/c/form/input.vue')).toBe('FormInput');
    expect(componentName('/c', '/c/product/card/index.vue')).toBe('ProductCard');
    expect(srcDirOf(root)).toBe(join(root, 'app'));
    expect(isAppModule(root, join(root, 'app/components/X.vue'))).toBe(true);
    expect(isAppModule(root, join(root, 'app/components/X.stories.ts'))).toBe(false);
  });

  test('adds imports for used names that are not declared', async () => {
    const table = await buildTable(root);
    const sfc = `<script setup lang="ts">\nconst { add } = useCart();\nconst ref = 1;\n</script>\n<template><NuxtLink to="/">{{ formatYen(1) }}</NuxtLink><product-card /></template>`;
    const out = injectIntoSfc(sfc, table, join(root, 'app/components/X.vue'));
    expect(out).toContain('import { useCart } from');
    expect(out).toContain('import { formatYen } from');
    expect(out).toContain('import { NuxtLink } from');
    expect(out).toContain(
      `import ProductCard from ${JSON.stringify(join(root, 'app/components/product/ProductCard.vue'))}`,
    );
    expect(out).not.toContain('import { ref }');

    const noSetup = injectIntoSfc(
      '<template><ClientOnly /></template>',
      table,
      join(root, 'app/x.vue'),
    );
    expect(noSetup).toStartWith('<script setup>\nimport { ClientOnly }');
    expect(injectIntoSfc('<template><p /></template>', table, 'x.vue')).toBe(
      '<template><p /></template>',
    );

    const mod = injectIntoModule('export const n = computed(() => useState("a"));', table, 'x.ts');
    expect(mod).toContain('import { computed } from');
    expect(mod).toContain('import { useState } from');
  });

  test('the example builds', async () => {
    const outDir = join(outRoot, 'nuxt');
    await buildStatic({ cwd: root, outDir, quiet: true });
    expect(entryIds(await readJson(join(outDir, 'index.json')))).toContain(
      'shop-productlist--default',
    );
  });
});

describe('sveltekit', () => {
  test('the example builds ($lib, kit.alias, $app/*, $env/static/public)', async () => {
    const outDir = join(outRoot, 'sveltekit');
    const res = await buildStatic({ cwd: join(examples, 'sveltekit'), outDir, quiet: true });
    const js = await Promise.all(
      res.files.filter((f) => f.endsWith('.js')).map(async (f) => Bun.file(join(outDir, f)).text()),
    );
    expect(js.join('\n')).toContain('support@example.com');
    expect(entryIds(await readJson(join(outDir, 'index.json')))).toContain(
      'components-navbar--on-blog',
    );
  });

  test('private env is refused', async () => {
    const dir = await mkdtemp(join(examples, 'sveltekit/.tmp-'));
    try {
      await Bun.write(
        join(dir, 'src/A.stories.ts'),
        "import { SECRET } from '$env/static/private';\nexport default { title: 'A', render: () => SECRET };\nexport const B = {};\n",
      );
      await Bun.write(
        join(dir, 'bunfig.toml'),
        '[serve.static]\nplugins = ["../../../src/frameworks/sveltekit/plugin.ts"]\n',
      );
      await Bun.write(
        join(dir, 'web-catalog.config.ts'),
        "export default { renderer: 'svelte' };\n",
      );
      await expect(
        buildStatic({ cwd: dir, outDir: join(dir, 'out'), quiet: true }),
      ).rejects.toThrow('server-only');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
