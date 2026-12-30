/** Projects with a Vite config, bundled (src/compile/vite/plugin.ts, query.ts, workerBuild.ts, styles.ts). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { join } from 'node:path';

import stylesPlugin from '../../../src/compile/styles/plugin';
import { vitePlugin } from '../../../src/compile/vite/plugin';
import { answer, buildWorker } from '../../../src/compile/vite/workerBuild';
import { buildStatic } from '../../../src/server/build/static';
import { isRecord } from '../../../src/shared/guards';
import { project, removeProjects } from '../../support/styleProject';
import { openVite, SOROE_CONFIG } from '../../support/viteProjects';

afterAll(removeProjects);

/** Bundles `src/main.ts` of a project and runs it: what it exports, and the CSS next to it. */
async function run(
  files: Record<string, string>,
): Promise<{ out: Record<string, unknown>; css: string; root: string }> {
  const { root, vite } = await openVite(files);
  const result = await Bun.build({
    entrypoints: [join(root, 'src/main.ts')],
    root,
    outdir: join(root, 'out'),
    target: 'browser',
    plugins: [vitePlugin(vite, { root }), stylesPlugin],
    define: vite.define,
  });
  const texts = await Promise.all(
    result.outputs.filter((o) => o.path.endsWith('.css')).map((o) => o.text()),
  );
  const mod: unknown = await import(join(root, 'out/src/main.js'));
  return { out: isRecord(mod) ? { ...mod } : {}, css: texts.join('\n'), root };
}

const textAt = async (url: unknown): Promise<string> => {
  const res = await fetch(String(url));
  return res.text();
};

describe('import queries', () => {
  test('?raw, ?url, ?inline, ?no-inline and queries Vite does not know', async () => {
    const { out } = await run({
      'vite.config.ts': 'export default {};',
      'src/a.md': '# "a"',
      'src/dot.svg': '<svg/>',
      'src/box.css': '.box { color: red }',
      'src/code.ts': 'export const n: number = 1;',
      'src/main.ts': `
        import raw from './a.md?raw';
        import url from './dot.svg?url';
        import kept from './dot.svg?no-inline';
        import data from './dot.svg?inline';
        import css from './box.css?inline';
        import cssUrl from './box.css?url';
        import scriptUrl from './code.ts?url';
        import other from './dot.svg?w=100';
        import { n } from './code?v=1';
        export { raw, url, kept, data, css, cssUrl, scriptUrl, other, n };`,
    });
    expect(out).toMatchObject({ raw: '# "a"', n: 1 });
    expect(out['url']).toMatch(/dot-\w+\.svg$/u);
    expect(out['kept']).toBe(out['url']);
    expect(out['other']).toBe(out['url']);
    expect(await textAt(out['data'])).toBe('<svg/>');
    expect(out['css']).toContain('color: red');
    expect(await textAt(out['cssUrl'])).toContain('color: red');
    expect(await textAt(out['scriptUrl'])).toContain('const n');
  });

  test('workers are bundled with the project’s settings', async () => {
    const files = {
      'soroe.config.ts': SOROE_CONFIG,
      'vite.config.ts': 'export default { define: { __N__: "2" } };',
      'src/double.ts': 'export const double = (n: number) => n * __N__;',
      'src/worker.ts':
        "import { double } from './double';\nonmessage = (e) => postMessage(double(e.data));",
      'src/main.ts': `
        import Double from './worker?worker';
        import Shared from './worker?sharedworker';
        import url from './worker?worker&url';
        export const viaUrl = new Worker(new URL('./worker.ts', import.meta.url));
        export { Double, Shared, url };`,
    };
    const { out, root } = await run(files);
    const ask = (worker: Worker, n: number): Promise<unknown> =>
      new Promise((resolve) => {
        worker.addEventListener('message', (e: MessageEvent<unknown>) => {
          worker.terminate();
          resolve(e.data);
        });
        // oxlint-disable-next-line unicorn/require-post-message-target-origin -- window ではなく Worker
        worker.postMessage(n);
      });
    const { Double, viaUrl } = out as unknown as { Double: new () => Worker; viaUrl: Worker };
    expect(await ask(new Double(), 21)).toBe(42);
    expect(await ask(viaUrl, 4)).toBe(8);
    expect(String(out['Shared'])).toContain('new SharedWorker(');
    expect(await textAt(out['url'])).toContain('postMessage');

    // What the process of its own does
    const file = join(root, 'src/worker.ts');
    const at = { root, configDir: undefined };
    const { code, inputs } = await buildWorker(file, { ...at, mode: 'development' });
    expect(code).toContain('* 2');
    expect(inputs).toContain(join(root, 'src/double.ts'));
    const input = JSON.stringify({ file, root, mode: 'production' });
    const send = Object.getOwnPropertyDescriptor(process, 'send');
    const sent: unknown[] = [];
    process.send = (message: unknown, ...rest: unknown[]) => {
      sent.push(message);
      const done = rest.at(-1);
      if (typeof done === 'function') Reflect.apply(done, undefined, []);
      return true;
    };
    const exit = await answer(input);
    if (send === undefined) Reflect.deleteProperty(process, 'send');
    else Object.defineProperty(process, 'send', send);
    expect(exit).toBe(0);
    expect(sent).toMatchObject([{ inputs }]);
    await Bun.write(join(root, 'src/double.ts'), "import './none';");
    await expect(buildWorker(file, { ...at, mode: 'production' })).rejects.toThrow('./none');
    const errors = spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await answer(input)).toBe(1);
    expect(String(errors.mock.calls[0])).toContain('./none');
    errors.mockRestore();
  });

  test('a worker that cannot be bundled stops the build', async () => {
    await expect(
      run({
        'soroe.config.ts': SOROE_CONFIG,
        'vite.config.ts': 'export default {};',
        'src/worker.ts': "import './none';",
        'src/main.ts': "import './worker?worker';",
      }),
    ).rejects.toThrow();
  });
});

describe('plugins and aliases', () => {
  test('made-up modules, other kinds of files, and code in between', async () => {
    const { out } = await run({
      'vite.config.ts': `import { join } from 'node:path';
        const src = join(import.meta.dirname, 'src');
        export default {
          resolve: { alias: { '@': src } },
          plugins: [
            { name: 'virtual', resolveId: (id) => id.startsWith('virtual:') ? '\\0' + id : null,
              load: (id) => id === '\\0virtual:a' ? "import { b } from './src/b'; export const a = 'a' + b;"
                : id === '\\0virtual:json' ? { code: '{"j": 1}', moduleType: 'json' } : null },
            { name: 'yaml', transform: (code, id) => id.endsWith('.yaml') ? 'export default ' + JSON.stringify(code.trim()) : null },
            { name: 'stars', load: (id) => id.endsWith('.star') ? 'export default "star";' : null },
            { name: 'replace', transform: (code) => code.replace('__HERE__', '"here"') },
          ],
        };`,
      'src/b.ts': "export const b: string = 'b';",
      'src/data.yaml': 'k: v\n',
      'src/plain.txt': 'text',
      'src/x.star': '***',
      'src/main.ts': `
        import { a } from 'virtual:a';
        import json from 'virtual:json';
        import yaml from '@/data.yaml';
        import star from './x.star';
        import { b } from '@/b';
        import { h } from 'preact';
        declare const __HERE__: string;
        const lazy: Record<string, unknown> = import.meta.glob('./b.ts', { eager: true, import: 'b' });
        export const here = __HERE__;
        export const isFn = typeof h;
        export { a, json, yaml, star, b, lazy };`,
    });
    expect(out).toMatchObject({
      a: 'ab',
      json: { j: 1 },
      yaml: 'k: v',
      star: 'star',
      b: 'b',
      here: 'here',
      isFn: 'function',
      lazy: { './b.ts': 'b' },
    });
  });

  test('a module no plugin has the code of', async () => {
    const files = {
      'vite.config.ts':
        "export default { plugins: [{ name: 'half', resolveId: (id) => id === 'half' ? 'virtual:half' : null }] };",
      'src/main.ts': "import 'half';",
    };
    const failure = await run(files).then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(Bun.inspect(failure)).toContain('no Vite plugin gave the code of');
  });
});

describe('stylesheets', () => {
  test('css: additionalData, PostCSS settings, class names and aliases', async () => {
    const { out, css } = await run({
      'vite.config.ts': `import { join } from 'node:path';
        const brand = { postcssPlugin: 'brand', Declaration(d) { if (d.value === 'brand') d.value = 'teal'; } };
        export default {
          resolve: { alias: { '~css/': join(import.meta.dirname, 'src/css') + '/' } },
          css: {
            postcss: { plugins: [brand] },
            modules: { localsConvention: 'camelCase' },
            preprocessorOptions: {
              scss: { additionalData: async (code, file) => ({ content: '$c: brand; /* ' + (file.endsWith('.scss')) + ' */' + code }) },
              less: { additionalData: '@l: 3px;', modifyVars: { m: '4px' } },
              styl: { additionalData: (code) => 's = 5px\\n' + code, define: { d: 6 } },
            },
          },
        };`,
      'src/css/_part.scss': '.part { top: 9px }',
      'src/a.scss': "@import '~css/part'; .a { color: $c }",
      'src/b.less': '.b { left: @l; right: @m }',
      'src/c.styl': '.c\n  left s\n  z-index d\n',
      'src/d.module.css': '.my-box { color: brand }',
      'src/main.ts': `
        import './a.scss'; import './b.less'; import './c.styl';
        import classes from './d.module.css';
        export { classes };`,
    });
    const flat = css.replaceAll(/\s+/gu, ' ');
    expect(flat).toContain('.part { top: 9px;');
    expect(flat).toMatch(/\.a \{ color: (?:teal|#008080);/u);
    expect(flat).toContain('left: 3px; right: 4px;');
    expect(flat).toContain('z-index: 6; left: 5px;');
    const { classes } = out;
    expect(isRecord(classes) ? Object.keys(classes).toSorted() : []).toEqual(['my-box', 'myBox']);
  });

  test('a plugin that works on CSS as written, and PostCSS in another folder', async () => {
    const { css } = await run({
      'vite.config.ts': `export default {
        css: { postcss: './config' },
        plugins: [{ name: 'early', enforce: 'pre', transform: {
          filter: { id: /\\.css$/ },
          handler(code, id) { this.addWatchFile(id + '.ts'); return code.replace('early', 'later'); },
        } }],
      };`,
      'config/postcss.config.cjs':
        "module.exports = { plugins: [{ postcssPlugin: 'b', Declaration(d) { if (d.value === 'later') d.value = '1px'; } }] };",
      'src/a.css': '.a { top: early }',
      'src/main.ts': "import './a.css';",
    });
    expect(css.replaceAll(/\s+/gu, ' ')).toContain('.a { top: 1px;');
  });
});

describe('components and the whole catalog', () => {
  test.each(['vue', 'svelte'])('.%s files go through the project’s plugins', async (name) => {
    const plugin = name === 'vue' ? 'vite:vue' : 'vite-plugin-svelte';
    const root = await project({
      'soroe.config.ts': `export default { renderer: '${name}', stories: ['src/*.stories.ts'] };`,
      'vite.config.ts': `import { join } from 'node:path';
        export default {
          resolve: { alias: { '@': join(import.meta.dirname, 'src') } },
          plugins: [
            { name: '${plugin}' },
            { name: 'early', enforce: 'pre', transform: (code, id) => /App\\.\\w+$/.test(id) ? code.replace('BEFORE', 'after') : null },
            { name: 'late', transform: (code) => code.replace('LATE', 'done') },
          ],
        };`,
      'src/text.ts': "export const text = 'found';",
      [`src/App.${name}`]:
        name === 'vue'
          ? "<script setup>import { text } from '@/text'; const mark = 'LATE';</script>\n<template><p>BEFORE {{ text }} {{ mark }}</p></template>"
          : "<script>import { text } from '@/text'; const mark = 'LATE';</script>\n<p>BEFORE {text} {mark}</p>",
      'src/App.stories.ts': `import App from './App.${name}';\nexport default { title: 'App', component: App };\nexport const One = {};`,
    });
    const outDir = join(root, 'out');
    const { files } = await buildStatic({ cwd: root, outDir, quiet: true });
    const texts = await Promise.all(
      files.filter((f) => f.endsWith('.js')).map((f) => Bun.file(join(outDir, f)).text()),
    );
    const js = texts.join('\n');
    [/after /u, /["'`]found["'`]/u, /["'`]done["'`]| done/u].forEach((part) => {
      expect([part.source, part.test(js)]).toEqual([part.source, true]);
    });
    expect(js.includes('BEFORE')).toBe(false);
    expect(js.includes("'LATE'") || js.includes('"LATE"')).toBe(false);
  });
});
