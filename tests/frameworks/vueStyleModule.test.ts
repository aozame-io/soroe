/** `<style module>` in a Vue component: `$style` has the class names, and the CSS stays in the component. */
import { afterAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests } from '../../src/server/runner/runner';

const repo = join(import.meta.dir, '../..');
const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

const BOX = `<script setup lang="ts">
import { useCssModule } from 'vue';

defineProps<{ label: string }>();
const classes = useCssModule('classes');
</script>

<template>
  <p :class="$style.box" data-box>{{ label }}</p>
  <p :class="classes.note" data-note>note</p>
</template>

<style module>
.box {
  color: rgb(200, 0, 0);
}
</style>

<style module="classes">
.note {
  color: rgb(0, 0, 200);
}
</style>
`;

/** Another component with the same class name: its color must not reach the first one. */
const OTHER = `<template>
  <p :class="$style.box" data-other>other</p>
</template>

<style module>
.box {
  color: rgb(0, 150, 0);
}
</style>
`;

const STORY = `import Box from './Box.vue';
import Other from './Other.vue';

export default { component: Box, args: { label: 'Box' } };

const color = (el: Element | null): string => (el === null ? 'missing' : getComputedStyle(el).color);

export const Basic = {
  render: (args: { label: string }) => ({
    components: { Box, Other },
    setup: () => ({ args }),
    template: '<Box v-bind="args" /><Other />',
  }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const found = [
      color(canvasElement.querySelector('[data-box]')),
      color(canvasElement.querySelector('[data-note]')),
      color(canvasElement.querySelector('[data-other]')),
    ].join(' | ');
    if (found !== 'rgb(200, 0, 0) | rgb(0, 0, 200) | rgb(0, 150, 0)') throw new Error(found);
  },
};
`;

async function project(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-vue-module-'));
  made.push(dir);
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(repo, join(dir, 'node_modules/@soroe/soroe'), 'dir');
  await symlink(join(repo, 'node_modules/vue'), join(dir, 'node_modules/vue'), 'dir');
  const files = {
    'soroe.config.ts': "export default { renderer: 'vue', stories: ['src/**/*.stories.ts'] };\n",
    'bunfig.toml': '[serve.static]\nplugins = ["@soroe/soroe/plugins/vue"]\n',
    'src/Box.vue': BOX,
    'src/Other.vue': OTHER,
    'src/Box.stories.ts': STORY,
  };
  await Promise.all(
    Object.entries(files).map(async ([rel, text]) => Bun.write(join(dir, rel), text)),
  );
  return dir;
}

test.each([
  ['a build', false],
  ['the dev bundle', true],
])(
  '$style and useCssModule() give the class names in %s',
  async (_, development) => {
    const summary = await runTests({ cwd: await project(), quiet: true, development });
    expect(summary.results.map((r) => `${r.status} ${r.error ?? ''}`)).toEqual(['passed ']);
  },
  60_000,
);
