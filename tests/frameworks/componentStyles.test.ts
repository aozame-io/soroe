/** `<style lang="...">` in `.vue` and `.svelte` files, in `soroe build` and on the dev server. */
import { afterAll, describe, expect, test } from 'bun:test';
import { join, resolve } from 'node:path';

import type { BunPlugin, OnLoadCallback, OnLoadResult, PluginBuilder } from 'bun';

import sveltePlugin from '../../src/compile/plugins/svelte';
import vuePlugin from '../../src/compile/plugins/vue';
import { refreshStyles } from '../../src/compile/styles/dev';
import { buildStatic } from '../../src/server/build/static';
import { project, removeProjects } from '../support/styleProject';

afterAll(removeProjects);

const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const SHARED = {
  'src/css/_v.scss': '$c: #010203;',
  'src/css/v.less': '@l: #040506;',
  'src/css/v.styl': 's = #070809',
};

/** A project of one framework, whose bunfig names this repository's plugin. */
async function component(
  framework: 'vue' | 'svelte',
  files: Record<string, string>,
): Promise<string> {
  const plugin = JSON.stringify(
    resolve(import.meta.dir, `../../src/compile/plugins/${framework}.ts`),
  );
  const root = await project({
    ...SHARED,
    'bunfig.toml': `[serve.static]\nplugins = [${plugin}]\n`,
    'soroe.config.ts': `export default { renderer: '${framework}', stories: ['src/*.stories.ts'] };`,
    'src/A.stories.ts': `import A from './A.${framework}';\nexport default { title: 'A', component: A };\nexport const One = {};\n`,
    ...files,
  });
  await Bun.write(join(root, 'src/css/dot.png'), Buffer.from(PIXEL, 'base64'));
  return root;
}

async function buildText(root: string, ext: string): Promise<string> {
  const outDir = join(root, 'out');
  const { files } = await buildStatic({ cwd: root, outDir, quiet: true });
  const texts = await Promise.all(
    files.filter((f) => f.endsWith(ext)).map((f) => Bun.file(join(outDir, f)).text()),
  );
  return texts.join('\n');
}

type Loader = (path: string, namespace?: string) => Promise<string>;

/** What the dev server would get from `plugin` for a file of the project at `root`. */
function devLoader(plugin: BunPlugin, root: string): Loader {
  const loaders: { filter: RegExp; namespace: string; load: OnLoadCallback }[] = [];
  const build = {
    config: { root },
    onResolve: () => undefined,
    onLoad: (at: { filter: RegExp; namespace?: string }, load: OnLoadCallback) =>
      loaders.push({ filter: at.filter, namespace: at.namespace ?? 'file', load }),
  };
  void plugin.setup(build as unknown as PluginBuilder);
  return async (path, namespace = 'file') => {
    const found = loaders.find((l) => l.namespace === namespace && l.filter.test(path));
    const result = (await found?.load({ path } as Parameters<OnLoadCallback>[0])) as
      | (OnLoadResult & { contents: string })
      | undefined;
    return result?.contents ?? '';
  };
}

const generated = (code: string): string =>
  /import "(?<path>[^"]+)"/u.exec(code)?.groups?.['path'] ?? '';

describe('Vue', () => {
  const SFC = `<script setup lang="ts">
const width = '3px';
</script>
<template><b class="a">x</b></template>
<style lang="scss" scoped>
@use './css/v';
.a { &.b { color: v.$c; border-top: v-bind(width) solid; } }
</style>
<style lang="less">
@import './css/v';
.l { .m { color: @l; background: url('./css/dot.png'); } }
</style>
<style lang="stylus">
@import './css/v'
.s
  color s
</style>
<style>.last { top: 0 }</style>
`;

  test('soroe build: every language, scoped and v-bind(), in the order of the file', async () => {
    const css = await buildText(await component('vue', { 'src/A.vue': SFC }), '.css');
    expect(css).toMatch(
      /\.a\.b\[data-v-\w+\]\{color:#010203;border-top:var\(--\w+-width\)\s?solid/u,
    );
    expect(css).toMatch(/\.l \.m\{color:#040506;background:url\("?data:image\/png/u);
    expect(css).toContain('.s{color:#070809}');
    const order = ['#010203', '#040506', '#070809', '.last'].map((s) => css.indexOf(s));
    expect(order).toEqual(order.toSorted((a, b) => a - b));
  });

  test("the project's PostCSS config runs on them", async () => {
    const root = await component('vue', {
      'postcss.config.mjs':
        "export default { plugins: [{ postcssPlugin: 'x', Declaration(d) { if (d.value === 'brand') d.value = '#0a0b0c'; } }] };",
      'src/A.vue':
        '<template><b class="a">x</b></template>\n<style scoped>.a { color: brand }</style>\n',
    });
    expect(await buildText(root, '.css')).toMatch(/\.a\[data-v-\w+\]\{color:#0a0b0c\}/u);
  });

  test('an unknown language fails with its name', async () => {
    const root = await component('vue', {
      'src/A.vue': '<template><b /></template>\n<style lang="sss">\na\n</style>\n',
    });
    await expect(buildText(root, '.css')).rejects.toThrow('<style lang="sss"> is not supported');
  });

  test('dev: a changed partial writes the style again', async () => {
    const root = await component('vue', { 'src/A.vue': SFC });
    const load = devLoader(vuePlugin, root);
    const file = join(root, 'src/A.vue');
    expect(await load(file)).toContain(`"vue-style:${file}?0.scss"`);
    const target = generated(await load(`${file}?0.scss`, 'soroe-vue-style'));
    expect(await Bun.file(target).text()).toContain('#010203');
    await Bun.write(join(root, 'src/css/_v.scss'), '$c: #0f0f0f;');
    await refreshStyles(root, [join(root, 'src/css/_v.scss')]);
    expect(await Bun.file(target).text()).toContain('#0f0f0f');
    // An edit took the style out: nothing is left of it
    await Bun.write(file, '<template><b>x</b></template>\n');
    await refreshStyles(root, [join(root, 'src/css/_v.scss')]);
    expect(await Bun.file(target).text()).not.toContain('#0f0f0f');
  });
});

describe('Svelte', () => {
  const COMPONENT = `<script>
  import B from './B.svelte';
</script>
<p class="a"><b class="b">x</b><i class="later">y</i><B /></p>
<style lang="scss">
  @use './css/v';
  .a { .b { color: v.$c; } }
</style>
`;
  const CHILD = `<u class="s">s</u>
<style lang="stylus">
  @import './css/v'
  .s
    color s
    background url('./css/dot.png')
</style>
`;

  test('soroe build: the CSS is in the component, with the files it names', async () => {
    const root = await component('svelte', { 'src/A.svelte': COMPONENT, 'src/B.svelte': CHILD });
    const js = await buildText(root, '.js');
    expect(js).toMatch(/\.a\.svelte-\w+ \.b:where\(\.svelte-\w+\)\s*\{\s*color: ?#010203/u);
    expect(js).toMatch(
      /\.s\.svelte-\w+\s*\{\s*color: ?#070809;\s*background: ?url\(\\?"data:image\/png/u,
    );
  });

  test('a language of a preprocessor of its own is left alone', async () => {
    const root = await component('svelte', {
      'src/A.svelte': '<b class="a">x</b>\n<style lang="mine">.a { color: #010101 }</style>\n',
    });
    expect(await buildText(root, '.js')).toContain('#010101');
  });

  test('dev: a changed partial writes the style again, also for elements it did not select', async () => {
    const root = await component('svelte', { 'src/A.svelte': COMPONENT, 'src/B.svelte': CHILD });
    const load = devLoader(sveltePlugin, root);
    const code = await load(join(root, 'src/A.svelte'));
    expect(code).not.toContain('#010203');
    expect(code).toMatch(/class="later svelte-\w+"/u);
    const target = /import "(?<path>[^"]*soroe-styles[^"]+)"/u.exec(code)?.groups?.['path'] ?? '';
    expect(await Bun.file(target).text()).toContain('#010203');
    await Bun.write(join(root, 'src/css/_v.scss'), '$c: #0f0f0f;\n.later { top: 0 }');
    await refreshStyles(root, [join(root, 'src/css/_v.scss')]);
    const css = await Bun.file(target).text();
    expect(css).toContain('#0f0f0f');
    expect(css).toMatch(/\.later\.svelte-/u);
  });

  test('dev: an edited style gets a class of its own, as Svelte adds each class once', async () => {
    const file = 'src/A.svelte';
    const source = '<b class="a">x</b>\n<style>.a { top: 0 }</style>\n';
    const root = await component('svelte', { [file]: source });
    const load = devLoader(sveltePlugin, root);
    const classOf = async (): Promise<string | undefined> =>
      /svelte-\w+/u.exec(await load(join(root, file)))?.[0];
    const before = await classOf();
    await Bun.write(join(root, file), source.replace('top', 'left'));
    expect(before).toBeString();
    expect(await classOf()).not.toBe(before);
  });
});
