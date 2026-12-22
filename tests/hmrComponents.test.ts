/**
 * Vue and Svelte on the real dev server: saving a module that only a component further down reads
 * (story → Panel → Inner → value.ts) shows on the page, without a reload. Both renderers keep the
 * components they mounted, so the preview mounts the story anew (`remountOnUpdate`).
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { warmChrome } from './chrome';
import { project, removeProjects } from './styleProject';

warmChrome();
afterAll(removeProjects);

const CLI = join(import.meta.dir, '../src/cli.ts');
const PLUGINS = join(import.meta.dir, '../src/plugins');

/** The page's text once it is `text`; what it shows after 10 s otherwise. */
async function shown(view: Bun.WebView, text: string): Promise<string | undefined> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- ページの変化を順番にポーリングするため
    const now = await view.evaluate<string | undefined>(
      'document.querySelector("#msg")?.textContent',
    );
    if (now === text || Date.now() > deadline) return now;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(20);
  }
}

/** Waits until the dev server answers. */
async function answers(url: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  for (;;) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 起動するまで順番に待つため
      await fetch(url);
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await Bun.sleep(50);
    }
  }
}

const FRAMEWORKS = [
  {
    name: 'vue',
    port: 16_131,
    panel: `<script setup>import Inner from './Inner.vue';</script>\n<template><div><Inner /></div></template>\n`,
    inner: (mark: string) =>
      `<script setup>import { value } from './value';</script>\n<template><p id="msg">{{ value }}${mark}</p></template>\n`,
  },
  {
    name: 'svelte',
    port: 16_132,
    panel: `<script>import Inner from './Inner.svelte';</script>\n<div><Inner /></div>\n`,
    inner: (mark: string) =>
      `<script>import { value } from './value';</script>\n<p id="msg">{value}${mark}</p>\n`,
  },
];

describe('hot updates below the component of a story', () => {
  test.each(FRAMEWORKS)(
    '$name: a module and a child component show when saved',
    async ({ name, port, panel, inner }) => {
      const root = await project({
        'bunfig.toml': `[serve.static]\nplugins = [${JSON.stringify(join(PLUGINS, `${name}.ts`))}]\n`,
        'soroe.config.ts': `export default { renderer: '${name}', stories: ['src/*.stories.ts'] };\n`,
        'src/value.ts': "export const value = 'one';\n",
        [`src/Inner.${name}`]: inner(''),
        [`src/Panel.${name}`]: panel,
        'src/Panel.stories.ts': `import Panel from './Panel.${name}';\nexport default { title: 'Panel', component: Panel };\nexport const Default = {};\n`,
      });
      // The CLI, not startDevServer: Bun reads the plugins from the bunfig of the process
      const server = Bun.spawn([process.execPath, CLI, 'dev', '-p', String(port)], {
        cwd: root,
        stdout: 'ignore',
        stderr: 'inherit',
      });
      const path = process.env['BUN_CHROME_PATH'];
      const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
      const view = new Bun.WebView({
        backend:
          path === undefined || path === ''
            ? { type: 'chrome', url: false, argv }
            : { type: 'chrome', url: false, path, argv },
      });
      try {
        const page = `http://localhost:${String(port)}/iframe.html?id=panel--default`;
        await answers(page);
        await view.navigate(page);
        expect(await shown(view, 'one')).toBe('one');
        await view.evaluate('globalThis.__marker = 1');

        await Bun.write(join(root, 'src/value.ts'), "export const value = 'two';\n");
        expect(await shown(view, 'two')).toBe('two');
        await Bun.write(join(root, `src/Inner.${name}`), inner('!'));
        expect(await shown(view, 'two!')).toBe('two!');
        expect(await view.evaluate<number | undefined>('globalThis.__marker')).toBe(1);
      } finally {
        view.close();
        server.kill();
        await server.exited;
      }
    },
    60_000,
  );
});
