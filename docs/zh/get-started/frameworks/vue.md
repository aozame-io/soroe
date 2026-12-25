# Vue

Vue 3 单文件组件由 Bun 打包器插件编译。请将它添加到项目根目录的 `bunfig.toml`，开发服务器和 `soroe build` 都从那里读取：

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/plugins/vue"]
```

如果项目的 `vite.config.*` 中有 `@vitejs/plugin-vue`，则不需要这项配置（[使用 Vite 的项目](../../configure/vite.md)）。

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

支持 `<script setup>`、`<script lang="ts">`、选项式 API、`<style scoped>` 和 `<style module>`（`$style`、`useCssModule()`）。`defineProps<Props>()` 可以使用从其他文件导入的类型；与 `@vitejs/plugin-vue` 一样，项目中安装了 `typescript` 时，还可以
`extends` 包中的类型。安装相应的编译器后，可以使用 `<style lang="scss">` 等[样式语言](../../configure/styling-and-css.md#styles-in-vue-and-svelte-components)。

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

Vue 通过 TypeScript 的 API 查找包中的类型，以及 `@/types` 这类路径别名指向的类型，而 TypeScript 7 没有这个 API。
如果项目使用 TypeScript 7，请以 `typescript` 这个名称安装 TypeScript 6，并同时安装 7。这样 Vue 用 6 查找类型，`tsc` 仍然是 7：

```sh
bun add -d typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript
```

TypeScript 需要知道 `.vue` 的导入是什么。请在项目中声明一次：

```ts file=src/env.d.ts
declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent;
  export default component;
}
```

## 编写故事 {#writing-stories}

故事以 args 作为 props 渲染 `component`。与 Storybook 一样，既不是组件的 prop 也不是监听器（`onClick`）的 arg 会填充同名插槽：`default` 填充默认插槽，`footer` 填充 `<slot name="footer" />`。函数类型的 arg 会收到插槽的 props。`render` 函数可以返回用 `h()` 创建的 VNode，也可以返回带有 `template` 的组件对象，因为 `vue` 会解析为包含模板编译器的
完整构建：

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

如上所示，装饰器可以返回带有 `<story />` 占位符的组件。

## 插件与应用设置 {#plugins-and-app-setup}

要安装插件（Pinia、Vue Router、vue-i18n）、注册全局组件或 `provide` 值，请在预览文件中调用 `setup()`。传入的函数会在每个故事的应用挂载之前收到该应用，也可以是 `async` 函数。其行为与 `@storybook/vue3` 的 `setup()` 相同：

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';
import { setup } from '@soroe/soroe/vue';

setup((app) => {
  // app.use(createPinia());
  app.provide('locale', 'en');
});

const preview: Preview = {};

export default preview;
```

使用 [`storybook-compat` 插件](../../migration.md)时，从 `@storybook/vue3` 或 `@storybook/vue3-vite` 导入 `setup` 的预览文件无需修改即可运行。

<!-- translated from: 669bfc47f4a1 -->
