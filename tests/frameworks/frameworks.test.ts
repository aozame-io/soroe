import { afterAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { writePreviewEntry } from '../../src/build/builder';
import { buildStatic } from '../../src/build/static';
import { bunfigPlugins } from '../../src/config/bunfigPlugins';
import { loadConfig } from '../../src/config/config';
import { sourceSnippet as preactSnippet } from '../../src/renderers/preact';
import { sourceSnippet as vueSnippet } from '../../src/renderers/vue';
import { entryIds, readJson } from '../helpers';

const examples = join(import.meta.dir, '../../examples');
const outRoot = await mkdtemp(join(tmpdir(), 'soroe-frameworks-'));
afterAll(() => rm(outRoot, { recursive: true, force: true }));

// First in this file: once a project's typescript is registered, the compiler keeps it.
describe('vue without typescript installed', () => {
  test('defineProps<T>() still reads types imported from relative files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-vue-nots-'));
    await Bun.write(
      join(dir, 'props.ts'),
      'export interface Props { label: string; count?: number }\n',
    );
    await Bun.write(
      join(dir, 'Badge.vue'),
      '<script setup lang="ts">\nimport type { Props } from \'./props\';\ndefineProps<Props>();\n</script>\n<template><b>{{ label }}</b></template>\n',
    );
    const { compileSfc } = await import('../../src/plugins/vue');
    const { code } = await compileSfc(join(dir, 'Badge.vue'));
    await rm(dir, { recursive: true, force: true });
    expect(code).toMatch(/\blabel: \{ type:/u);
    expect(code).toMatch(/\bcount: \{ type:/u);
  });
});

describe('bunfig.toml plugins', () => {
  test('reads [serve.static] plugins relative to the project', async () => {
    expect(await bunfigPlugins(join(examples, 'vue'))).toEqual([
      resolve(import.meta.dir, '../../src/plugins/vue.ts'),
    ]);
  });

  test('no bunfig.toml means no plugins', async () => {
    expect(await bunfigPlugins(join(examples, 'preact'))).toEqual([]);
  });

  test('resolves package specifiers from the project', async () => {
    // Inside the repository, so that the package resolves from its node_modules
    const dir = join(import.meta.dir, '../../node_modules/.cache/soroe-bunfig-test');
    await Bun.write(join(dir, 'bunfig.toml'), '[serve.static]\nplugins = ["svelte/compiler"]\n');
    const [plugin] = await bunfigPlugins(dir);
    expect(plugin).toBeString();
    expect(plugin).toContain('svelte');
    await rm(dir, { recursive: true, force: true });
  });

  test('a module that is not a plugin fails the build with a clear message', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-bad-plugin-'));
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

  test('React stories use the automatic JSX runtime even with `"jsx": "react"` in tsconfig', async () => {
    // Outside node_modules: Bun ignores the tsconfig of folders inside it
    const dir = await mkdtemp(join(outRoot, 'classic-jsx-'));
    try {
      await Bun.write(join(dir, 'tsconfig.json'), '{ "compilerOptions": { "jsx": "react" } }\n');
      await mkdir(join(dir, 'node_modules'));
      await Promise.all(
        ['react', 'react-dom'].map(async (pkg) =>
          symlink(join(import.meta.dir, '../../node_modules', pkg), join(dir, 'node_modules', pkg)),
        ),
      );
      await Bun.write(
        join(dir, 'src/A.stories.tsx'),
        "export default { title: 'A' };\nexport const B = { render: () => <b>no React import</b> };\n",
      );
      await Bun.write(join(dir, 'soroe.config.ts'), "export default { renderer: 'react' };\n");
      const outDir = join(dir, 'out');
      // As the CLI runs: Bun's bundler also reads the tsconfig of the working folder
      const cwd = process.cwd();
      process.chdir(dir);
      const res = await buildStatic({ cwd: dir, outDir, quiet: true }).finally(() => {
        process.chdir(cwd);
      });
      const js = await Promise.all(
        res.files
          .filter((f) => f.endsWith('.js'))
          .map(async (f) => Bun.file(join(outDir, f)).text()),
      );
      const story = js.find((code) => code.includes('no React import')) ?? '';
      expect(story).not.toContain('React.createElement');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('defineProps<T>() reads types imported from other files and packages, as @vitejs/plugin-vue does', async () => {
    // Inside the repository, so that typescript resolves from its node_modules as in a project
    const cache = join(import.meta.dir, '../../node_modules/.cache');
    await mkdir(cache, { recursive: true });
    const dir = await mkdtemp(join(cache, 'soroe-vue-types-'));
    // A package type (`extends` across files) resolves with the project's typescript
    await Bun.write(
      join(dir, 'node_modules/@acme/types/package.json'),
      JSON.stringify({ name: '@acme/types', types: './index.d.ts' }),
    );
    await Bun.write(
      join(dir, 'node_modules/@acme/types/index.d.ts'),
      'export interface TriggerProps { value: string; disabled?: boolean }\n',
    );
    await Bun.write(
      join(dir, 'base.ts'),
      "import type { TriggerProps } from '@acme/types';\nexport interface Polymorphic { asChild?: boolean }\nexport interface Base extends TriggerProps, Polymorphic {}\n",
    );
    const file = join(dir, 'Tab.vue');
    await Bun.write(
      file,
      '<script setup lang="ts">\nimport type { Base } from \'./base.ts\';\ninterface Props extends Base { label: string }\ndefineProps<Props>();\n</script>\n<template><button>{{ label }}</button></template>\n',
    );
    const { compileSfc } = await import('../../src/plugins/vue');
    const { code } = await compileSfc(file);
    await rm(dir, { recursive: true, force: true });
    ['label', 'value', 'disabled', 'asChild'].forEach((prop) => {
      expect(code).toMatch(new RegExp(`\\b${prop}: \\{ type:`, 'u'));
    });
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
    // Text for a slot the docgen lists is written as a template
    const Panel = { name: 'Panel', __docgenInfo: { slots: { footer: {}, side: {} } } };
    expect(vueSnippet(Panel, { title: 'T', default: 'Body', footer: 'Foot', side: 3 })).toBe(
      `<Panel title="T" :side='3'>\n  Body\n  <template #footer>Foot</template>\n</Panel>`,
    );
    expect(vueSnippet(Panel, { footer: 'Foot' })).toBe(
      '<Panel>\n  <template #footer>Foot</template>\n</Panel>',
    );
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
    const copy = join(root, 'node_modules/.cache/soroe/renderers', file);
    const entry = await writePreviewEntry(await loadConfig(root), []);
    expect(await Bun.file(entry).text()).toContain(copy);
    const code = await Bun.file(copy).text();
    // The framework resolves from the project (the copy its components use); soroe's own files by path
    expect(code).toContain(framework);
    expect(code).not.toMatch(/from '\.\.?\//u);
  });
});
