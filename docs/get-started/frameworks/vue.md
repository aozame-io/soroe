# Vue

Vue 3 single-file components are compiled by a Bun bundler plugin. Add it to the `bunfig.toml` at the
root of your project; the dev server and `soroe build` both read it there:

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/plugins/vue"]
```

A project whose `vite.config.*` has `@vitejs/plugin-vue` does not need it ([Projects that use Vite](../../configure/vite.md)).

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'vue', stories: ['src/**/*.stories.ts'] });
```

```json file=package.json
{
  "name": "vue-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "@vue/compiler-sfc": "*", "vue": "*", "@soroe/soroe": "*" }
}
```

`<script setup>`, `<script lang="ts">`, the Options API and `<style scoped>` work.
`defineProps<Props>()` can use types imported from other files, including `extends` of types from
packages when `typescript` is installed in the project, as with `@vitejs/plugin-vue`.
`<style lang="scss">` and other [style languages](../../configure/styling-and-css.md#styles-in-vue-and-svelte-components)
work with their compiler installed.

```vue file=src/components/AppButton.vue
<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'primary' | 'secondary'; disabled?: boolean }>(), {
  variant: 'primary',
  disabled: false,
});
defineEmits<{ click: [event: MouseEvent] }>();
</script>

<template>
  <button type="button" :class="variant" :disabled="disabled" @click="$emit('click', $event)">
    <slot>Button</slot>
  </button>
</template>

<style scoped>
.primary {
  color: #fff;
  background: #3d4fd6;
}
</style>
```

TypeScript needs to know what a `.vue` import is. Declare it once in your project:

```ts file=src/env.d.ts
declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent;
  export default component;
}
```

## Writing stories

A story renders `component` with its args as props. An arg named `default` fills the default slot.
A `render` function can return a VNode made with `h()`, or a component object with a `template`,
since `vue` resolves to the full build that includes the template compiler:

```ts file=src/components/AppButton.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { h } from 'vue';

import AppButton from './AppButton.vue';

type Args = {
  variant: 'primary' | 'secondary';
  disabled: boolean;
  default: string;
  onClick: (event: MouseEvent) => void;
};

const meta: Meta<Args> = {
  title: 'Components/AppButton',
  component: AppButton,
  args: { variant: 'primary', disabled: false, default: 'Save', onClick: fn() },
  argTypes: { variant: { control: 'radio', options: ['primary', 'secondary'] } },
};

export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', default: 'Cancel' } };

export const WithRenderFunction: Story = {
  render: ({ default: label, ...args }) => h('div', [h(AppButton, args, () => label)]),
};

export const WithTemplate: Story = {
  render: (args) => ({
    components: { AppButton },
    setup: () => ({ args }),
    template: '<AppButton v-bind="args">{{ args.default }}</AppButton>',
  }),
  decorators: [() => ({ template: '<div style="padding: 16px"><story /></div>' })],
};
```

Decorators may return a component with a `<story />` placeholder, as above.
