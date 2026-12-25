# Vue

Vue 3 の単一ファイルコンポーネントは Bun のバンドラープラグインがコンパイルします。プラグインをプロジェクトのルートの `bunfig.toml` に
追加してください。開発サーバーも `soroe build` もこのファイルから読みます。

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/plugins/vue"]
```

`vite.config.*` に `@vitejs/plugin-vue` があるプロジェクトでは、この設定は不要です（[Vite を使うプロジェクト](../../configure/vite.md)）。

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

`<script setup>`、`<script lang="ts">`、Options API、`<style scoped>`、`<style module>`（`$style`、`useCssModule()`）が使えます。`defineProps<Props>()` には、ほかの
ファイルからインポートした型を使えます。`@vitejs/plugin-vue` と同じく、プロジェクトに `typescript` があれば、パッケージの型の
`extends` も含みます。`<style lang="scss">` などの[スタイルの言語](../../configure/styling-and-css.md#styles-in-vue-and-svelte-components)はコンパイラーを入れれば使えます。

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

Vue はパッケージの型と、`@/types` のようなパスエイリアスの先にある型を TypeScript の API で探しますが、TypeScript 7 には
この API がありません。プロジェクトの TypeScript が 7 のときは、次のコマンドで 6 を `typescript` という名前で入れ、7 を別の名前で並べてください。
Vue は 6 で型を探し、`tsc` は 7 のままです。

```sh
bun add -d typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript
```

TypeScript 向けに、`.vue` のインポートの型を宣言する必要があります。宣言はプロジェクトに 1 つあれば足ります。

```ts file=src/env.d.ts
declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent;
  export default component;
}
```

## ストーリーを書く {#writing-stories}

ストーリーは args を props として `component` を描画します。Storybook と同じく、コンポーネントの props でもリスナー（`onClick`）
でもない arg は、同じ名前のスロットに入ります。`default` はデフォルトスロットに、`footer` は `<slot name="footer" />` に入ります。
関数の arg はスロットの props を受け取ります。
`vue` はテンプレートコンパイラーを含むフルビルドに解決されるので、`render` 関数は `h()` で作った VNode のほか、`template` を
持つコンポーネントのオブジェクトも返せます。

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

デコレーターは上の例のように、`<story />` のプレースホルダーを持つコンポーネントを返せます。

## プラグインとアプリの準備 {#plugins-and-app-setup}

プラグイン（Pinia、Vue Router、vue-i18n）を入れる、グローバルコンポーネントを登録する、値を `provide` する、といった準備は、
プレビューファイルで `setup()` を呼んで行います。渡した関数は各ストーリーのアプリをマウントの前に受け取ります。`async` の
関数も渡せます。動きは `@storybook/vue3` の `setup()` と同じです。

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

[`storybook-compat` プラグイン](../../migration.md)を使っていれば、`setup` を `@storybook/vue3` や `@storybook/vue3-vite`
からインポートするプレビューファイルも、そのまま動きます。

<!-- translated from: 669bfc47f4a1 -->
