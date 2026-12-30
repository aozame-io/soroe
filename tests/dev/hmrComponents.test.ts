/**
 * Vue and Svelte on the real dev server: saving a module that only a component further down reads
 * (story → Panel → Inner → value.ts) shows on the page, without a reload. Both renderers keep the
 * components they mounted, so the preview mounts the story anew (`remountOnUpdate`).
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { warmChrome } from '../support/chrome';
import { openDev, shown } from '../support/devPage';
import { project, removeProjects } from '../support/styleProject';

warmChrome();
afterAll(removeProjects);

const PLUGINS = join(import.meta.dir, '../../src/compile/plugins');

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
      const { view, stop } = await openDev(root, port, 'panel--default');
      try {
        expect(await shown(view, 'one')).toBe('one');
        await view.evaluate('globalThis.__marker = 1');

        await Bun.write(join(root, 'src/value.ts'), "export const value = 'two';\n");
        expect(await shown(view, 'two')).toBe('two');
        await Bun.write(join(root, `src/Inner.${name}`), inner('!'));
        expect(await shown(view, 'two!')).toBe('two!');
        expect(await view.evaluate<number | undefined>('globalThis.__marker')).toBe(1);
      } finally {
        await stop();
      }
    },
    60_000,
  );
});
