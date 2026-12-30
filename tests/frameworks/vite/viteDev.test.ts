/** Projects with a Vite config on the dev server (src/compile/vite/servePlugin.ts, query.ts, devBunfig.ts). */
import { afterAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import type { OnLoadCallback, PluginBuilder } from 'bun';

import { serveBunfig, VITE_ENV } from '../../../src/compile/bundler/devBunfig';
import { refreshVite } from '../../../src/compile/vite';
import servePlugin from '../../../src/compile/vite/servePlugin';
import { warmChrome } from '../../support/chrome';
import { openDev, shown } from '../../support/devPage';
import { removeProjects } from '../../support/styleProject';
import { readProject } from '../../support/viteProjects';

warmChrome();
afterAll(removeProjects);

test('the generated bunfig has the plugin, define and the source of JSX', () => {
  const vite = { plugins: ['/vue.ts'], define: { __A__: '"x"' }, jsxImportSource: 'preact' };
  const text = serveBunfig('', '/app', false, false, vite);
  const { jsx, jsxImportSource, serve } = Bun.TOML.parse(text) as {
    jsx: string;
    jsxImportSource: string;
    serve: { static: { plugins: string[]; define: Record<string, string> } };
  };
  expect([jsx, jsxImportSource]).toEqual(['react-jsx', 'preact']);
  expect(serve.static.define).toEqual({ __A__: '"x"' });
  const [first, second] = serve.static.plugins;
  expect(first).toBe('/vue.ts');
  expect(second).toEndWith('vite/servePlugin.ts');
  // What the project's bunfig says itself stays
  const own = serveBunfig('[serve.static]\ndefine = { B = "1" }\n', '/app', false, true, {
    ...vite,
    jsxImportSource: undefined,
  });
  expect(own.match(/define/gu)).toHaveLength(1);
  expect(own).not.toContain('jsxImportSource');
});

describe('the plugin of the dev server', () => {
  type Loaders = { filter: RegExp; namespace: string; load: OnLoadCallback }[];

  async function setup(settings: string | undefined): Promise<Loaders> {
    const loaders: Loaders = [];
    const before = process.env[VITE_ENV];
    process.env[VITE_ENV] = settings;
    if (settings === undefined) Reflect.deleteProperty(process.env, VITE_ENV);
    await servePlugin.setup({
      config: { root: '/' },
      onResolve: () => undefined,
      onLoad: (at: { filter: RegExp; namespace?: string }, load: OnLoadCallback) =>
        loaders.push({ filter: at.filter, namespace: at.namespace ?? 'file', load }),
    } as unknown as PluginBuilder);
    if (before === undefined) Reflect.deleteProperty(process.env, VITE_ENV);
    else process.env[VITE_ENV] = before;
    return loaders;
  }

  test('text imports are modules of their own, written again when the file changes', async () => {
    const config = await readProject(
      { 'vite.config.ts': 'export default {};', 'src/a.md': 'one', 'src/a.css': '.a{top:1px}' },
      'development',
    );
    const loaders = await setup(JSON.stringify({ root: config.root }));
    const load = loaders.find((l) => l.namespace === 'soroe-vite')?.load;
    const textOf = async (query: string): Promise<() => Promise<string>> => {
      const args = { path: join(config.root, query) } as Parameters<OnLoadCallback>[0];
      const result = (await load?.(args)) as { contents: string } | undefined;
      const target = /from "(?<path>[^"]+)"/u.exec(result?.contents ?? '')?.groups?.['path'] ?? '';
      return () => Bun.file(target).text();
    };
    const [raw, css] = [await textOf('src/a.md?raw'), await textOf('src/a.css?inline')];
    expect(await raw()).toBe('export default "one";');
    expect(await css()).toContain('1px');
    // Asked for again by another importer
    await textOf('src/a.md?raw');
    await Bun.write(join(config.root, 'src/a.md'), 'two');
    await refreshVite(config, [join(config.root, 'src/a.md'), join(config.root, 'src/x.ts')]);
    expect(await raw()).toBe('export default "two";');
    await Bun.file(join(config.root, 'src/a.md')).delete();
    await refreshVite(config, [join(config.root, 'src/a.md')]);
    expect(await raw()).toBe('export default "";');
  });

  test('does nothing for a project without a Vite config', async () => {
    const { root } = await readProject({});
    expect(await setup(JSON.stringify({ root }))).toEqual([]);
  });
});

test('soroe dev: aliases, env, plugins and hot updates in Chrome', async () => {
  const { root } = await readProject({
    '.env.development': 'VITE_NAME=dev',
    'vite.config.ts': `import { join } from 'node:path';
      export default {
        resolve: { alias: { '@': join(import.meta.dirname, 'src') } },
        define: { __V__: '"v1"' },
        plugins: [{ name: 'virtual', resolveId: (id) => id === 'virtual:a' ? '\\0virtual:a' : null,
          load: (id) => id === '\\0virtual:a' ? 'export const a = "made up";' : null }],
      };`,
    'src/note.md': 'note',
    'src/value.ts': "export const value = 'one';",
    'src/A.stories.ts': `import { a } from 'virtual:a';
      import { value } from '@/value';
      import note from './note.md?raw';
      declare const __V__: string;
      const text = () => [a, value, note, __V__, import.meta.env.VITE_NAME, import.meta.env.DEV].join(' ');
      export default { title: 'A', render: () => '<p id="msg">' + text() + '</p>' };
      export const One = {};`,
  });
  const { view, stop } = await openDev(root, 16_133, 'a--one');
  try {
    const first = 'made up one note v1 dev true';
    expect(await shown(view, first)).toBe(first);
    await view.evaluate('globalThis.__marker = 1');
    await Bun.write(join(root, 'src/value.ts'), "export const value = 'two';");
    const second = first.replace('one', 'two');
    expect(await shown(view, second)).toBe(second);
    await Bun.write(join(root, 'src/note.md'), 'changed');
    const third = second.replace('note', 'changed');
    expect(await shown(view, third)).toBe(third);
    expect(await view.evaluate<number | undefined>('globalThis.__marker')).toBe(1);
  } finally {
    await stop();
  }
}, 60_000);
