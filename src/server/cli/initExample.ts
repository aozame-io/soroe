/** The example `soroe init` writes: one button with two stories, in the way of each renderer. */
const DARK = '#5b5bd6';
const LIGHT = '#e3e6ea';
const BOX = 'padding:8px 16px;border-radius:6px;border:0';

/** The two stories, the same for every renderer. */
const STORIES = `export const Primary: Story = { args: { primary: true } };
export const Secondary: Story = {};
`;

/** A function component in JSX. `pragma` names the JSX of the renderer, whatever the tsconfig says. */
const jsxStory = (
  pragma: string,
): string => `${pragma}import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

function Button({ label, primary = false, onClick }: { label: string; primary?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} style={{ padding: '8px 16px', borderRadius: 6, border: 0, background: primary ? '${DARK}' : '${LIGHT}', color: primary ? '#fff' : '#1d2330' }}>
      {label}
    </button>
  );
}

const meta = {
  title: 'Example/Button',
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button', onClick: fn() },
} satisfies Meta<typeof Button>;
export default meta;

type Story = StoryObj<typeof meta>;

${STORIES}`;

/** A story file for a component in a file of its own (`.vue`, `.svelte`). */
const componentStory = (
  file: string,
): string => `import type { Meta, StoryObj } from '@soroe/soroe';

import Button from './${file}';

type Args = { label: string; primary: boolean };

const meta: Meta<Args> = {
  title: 'Example/Button',
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button', primary: false },
};
export default meta;

type Story = StoryObj<Args>;

${STORIES}`;

const VUE = `<script setup lang="ts">
withDefaults(defineProps<{ label: string; primary?: boolean }>(), { primary: false });
</script>

<template>
  <button type="button" :class="{ primary }">{{ label }}</button>
</template>

<style scoped>
button {
  padding: 8px 16px;
  border: 0;
  border-radius: 6px;
  color: #1d2330;
  background: ${LIGHT};
}

.primary {
  color: #fff;
  background: ${DARK};
}
</style>
`;

const SVELTE = `<script lang="ts">
  let { label, primary = false }: { label: string; primary?: boolean } = $props();
</script>

<button type="button" class:primary>{label}</button>

<style>
  button {
    padding: 8px 16px;
    border: 0;
    border-radius: 6px;
    color: #1d2330;
    background: ${LIGHT};
  }

  .primary {
    color: #fff;
    background: ${DARK};
  }
</style>
`;

const ASTRO = `---
type Props = { label: string; primary?: boolean };
const { label, primary = false } = Astro.props;
---

<button type="button" class:list={{ primary }}>{label}</button>

<style>
  button {
    padding: 8px 16px;
    border: 0;
    border-radius: 6px;
    color: #1d2330;
    background: ${LIGHT};
  }

  .primary {
    color: #fff;
    background: ${DARK};
  }
</style>
`;

/** \`render\` returns what the renderer draws as HTML: a string (plain HTML) or a lit template. */
const htmlStory = (lit: boolean): string => `import type { Meta, StoryObj } from '@soroe/soroe';
${lit ? "import { html } from 'lit';\n" : ''}
type Args = { label: string; primary: boolean };

const meta: Meta<Args> = {
  title: 'Example/Button',
  tags: ['autodocs'],
  render: ({ label, primary }) =>
    ${lit ? 'html' : ''}\`<button style="${BOX};background:\${primary ? '${DARK}' : '${LIGHT}'};color:\${primary ? '#fff' : '#1d2330'}">\${label}</button>\`,
  args: { label: 'Button', primary: false },
};
export default meta;

type Story = StoryObj<Args>;

${STORIES}`;

/** A story with a template of its own: the args are what the template reads. */
const ANGULAR = `import type { Meta, StoryObj } from '@soroe/soroe/angular';

type Args = { label: string; primary: boolean };

const meta: Meta<Args> = {
  title: 'Example/Button',
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template: \`<button [style.background]="primary ? '${DARK}' : '${LIGHT}'" [style.color]="primary ? '#fff' : '#1d2330'" style="${BOX}">{{ label }}</button>\`,
  }),
  args: { label: 'Button', primary: false },
};
export default meta;

type Story = StoryObj<Args>;

${STORIES}`;

const DIR = 'src/stories';

/** The files of the example, by their path in the project. */
export function exampleFiles(renderer: string): Record<string, string> {
  switch (renderer) {
    case 'react': {
      return { [`${DIR}/Example.stories.tsx`]: jsxStory('') };
    }
    case 'preact': {
      return { [`${DIR}/Example.stories.tsx`]: jsxStory('/** @jsxImportSource preact */\n') };
    }
    case 'hono': {
      return { [`${DIR}/Example.stories.tsx`]: jsxStory('/** @jsxImportSource hono/jsx/dom */\n') };
    }
    case 'vue': {
      return {
        [`${DIR}/Button.vue`]: VUE,
        [`${DIR}/Example.stories.ts`]: componentStory('Button.vue'),
      };
    }
    case 'svelte': {
      return {
        [`${DIR}/Button.svelte`]: SVELTE,
        [`${DIR}/Example.stories.ts`]: componentStory('Button.svelte'),
      };
    }
    case 'astro': {
      return {
        [`${DIR}/Button.astro`]: ASTRO,
        [`${DIR}/Example.stories.ts`]: componentStory('Button.astro'),
      };
    }
    case 'angular': {
      return { [`${DIR}/Example.stories.ts`]: ANGULAR };
    }
    case 'lit': {
      return { [`${DIR}/Example.stories.ts`]: htmlStory(true) };
    }
    default: {
      return { [`${DIR}/Example.stories.ts`]: htmlStory(false) };
    }
  }
}
