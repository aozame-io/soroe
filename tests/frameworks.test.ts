import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { writePreviewEntry } from '../src/builder';
import { bunfigPlugins, loadConfig } from '../src/config';
import { sourceSnippet as preactSnippet } from '../src/renderers/preact';
import { sourceSnippet as vueSnippet } from '../src/renderers/vue';
import { buildStatic } from '../src/static';
import { entryIds, readJson } from './helpers';

const examples = join(import.meta.dir, '../examples');
const outRoot = await mkdtemp(join(tmpdir(), 'wc-frameworks-'));
afterAll(() => rm(outRoot, { recursive: true, force: true }));

describe('bunfig.toml plugins', () => {
  test('reads [serve.static] plugins relative to the project', async () => {
    expect(await bunfigPlugins(join(examples, 'vue'))).toEqual([
      resolve(import.meta.dir, '../src/plugins/vue.ts'),
    ]);
  });

  test('no bunfig.toml means no plugins', async () => {
    expect(await bunfigPlugins(join(examples, 'preact'))).toEqual([]);
  });

  test('resolves package specifiers from the project', async () => {
    // Inside the repository, so that the package resolves from its node_modules
    const dir = join(import.meta.dir, '../node_modules/.cache/wc-bunfig-test');
    await Bun.write(join(dir, 'bunfig.toml'), '[serve.static]\nplugins = ["svelte/compiler"]\n');
    const [plugin] = await bunfigPlugins(dir);
    expect(plugin).toBeString();
    expect(plugin).toContain('svelte');
    await rm(dir, { recursive: true, force: true });
  });

  test('a module that is not a plugin fails the build with a clear message', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'wc-bad-plugin-'));
    await Bun.write(join(dir, 'bunfig.toml'), '[serve.static]\nplugins = ["./not-a-plugin.ts"]\n');
    await Bun.write(join(dir, 'not-a-plugin.ts'), 'export default 42;\n');
    await Bun.write(
      join(dir, 'src/A.stories.ts'),
      "export default { title: 'A' };\nexport const B = {};\n",
    );
    await expect(buildStatic({ cwd: dir, outDir: join(dir, 'out'), quiet: true })).rejects.toThrow(
      'must default-export { name, setup }',
    );
    await rm(dir, { recursive: true, force: true });
  });
});

describe('framework examples build', () => {
  test.each([
    ['preact', 'preact', 'assets/Stepper.stories'],
    ['vue', 'vue', 'assets/AppButton.stories'],
    ['svelte', 'svelte', 'assets/Rating.stories'],
    ['lit', 'lit', 'assets/TagInput.stories'],
  ])('%s', async (name, renderer, chunk) => {
    const cwd = join(examples, name);
    const config = await loadConfig(cwd);
    expect(config.renderer).toBe(renderer);
    const outDir = join(outRoot, name);
    const res = await buildStatic({ cwd, outDir, quiet: true });
    expect(res.files.some((f) => f.startsWith(chunk))).toBe(true);
    expect(entryIds(await readJson(join(outDir, 'index.json'))).length).toBeGreaterThanOrEqual(5);
  });

  test('a .vue file becomes a component with scoped CSS', async () => {
    const outDir = join(outRoot, 'vue');
    const res = await buildStatic({ cwd: join(examples, 'vue'), outDir, quiet: true });
    const css = await Promise.all(
      res.files
        .filter((f) => f.endsWith('.css'))
        .map(async (f) => Bun.file(join(outDir, f)).text()),
    );
    // `.danger` from <style scoped> is rewritten to `.danger[data-v-<id>]`
    expect(css.join('\n')).toMatch(/\.danger\[data-v-[a-z0-9]+\]/u);
    // `vue` is the full build, so `template` strings compile in the browser (its HTML tokenizer is in)
    const js = await Promise.all(
      res.files.filter((f) => f.endsWith('.js')).map(async (f) => Bun.file(join(outDir, f)).text()),
    );
    expect(js.join('\n')).toContain('CDATA');
  });
});

describe('source snippets', () => {
  test('preact', () => {
    function Stepper() {
      return null;
    }
    expect(preactSnippet(Stepper, { label: 'Guests', max: 5, onChange: () => undefined })).toBe(
      '<Stepper label="Guests" max={5} onChange={() => {}} />',
    );
  });

  test('vue maps listeners to @events and the default arg to the slot', () => {
    const AppButton = { name: 'AppButton' };
    expect(
      vueSnippet(AppButton, {
        variant: 'danger',
        disabled: true,
        onClick: () => undefined,
        default: 'Delete',
      }),
    ).toBe('<AppButton variant="danger" disabled @click="() => {}">Delete</AppButton>');
    expect(vueSnippet({ __file: 'TodoList.vue' }, { limit: 3 })).toBe(`<TodoList :limit='3' />`);
  });
});

describe('framework renderers are bundled from the project', () => {
  test.each([
    ['preact', 'preact.tsx', "from 'preact'"],
    ['vue', 'vue.ts', "from 'vue'"],
    ['svelte', 'svelte.ts', "from 'svelte'"],
    ['lit', 'lit.ts', "from 'lit'"],
  ])('%s', async (name, file, framework) => {
    const root = join(examples, name);
    const copy = join(root, 'node_modules/.cache/web-catalog/renderers', file);
    const entry = await writePreviewEntry(await loadConfig(root), []);
    expect(await Bun.file(entry).text()).toContain(copy);
    const code = await Bun.file(copy).text();
    // The framework resolves from the project (the copy its components use); web-catalog's own files by path
    expect(code).toContain(framework);
    expect(code).not.toMatch(/from '\.\.?\//u);
  });
});
