# Svelte

Svelte 5 组件（runes）和 `.svelte.ts` 模块由项目 `bunfig.toml` 中的 Bun 打包器插件编译：

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/plugins/svelte"]
```

如果项目的 `vite.config.*` 中有 `@sveltejs/vite-plugin-svelte`，则不需要这项配置（[使用 Vite 的项目](../../configure/vite.md)）。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'svelte', stories: ['src/**/*.stories.{ts,svelte}'] });
```

```json file=package.json
{
  "name": "svelte-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "svelte": "*", "@soroe/soroe": "*" }
}
```

```svelte file=src/components/Counter.svelte
<script lang="ts">
  type Props = { label: string; step?: number; onchange?: (value: number) => void };

  let { label, step = 1, onchange }: Props = $props();
  let count = $state(0);
</script>

<button
  type="button"
  onclick={() => {
    count += step;
    onchange?.(count);
  }}
>
  {label}: {count}
</button>
```

与 `vite-plugin-svelte` 一样，解析包时优先使用其 `svelte` 导出条件，因此只提供该条件的组件库（`"svelte": "./dist/index.js"`）也能使用。

安装相应的编译器后，可以使用 `<style lang="scss">` 等[样式语言](../../configure/styling-and-css.md#styles-in-vue-and-svelte-components)。

`$props()` 的类型、其中的注释和默认值用于生成 [args 表](../../writing-docs/autodocs.md#docgen)和控件。`<!-- @component -->` 注释是组件的说明。

为 TypeScript 声明一次 `.svelte` 的导入：

```ts file=src/env.d.ts
declare module '*.svelte' {
  import type { Component } from 'svelte';

  const component: Component<Record<string, unknown>>;
  export default component;
}
```

## 用 Svelte 编写故事 {#writing-stories-in-svelte}

_0.0.2 之后新增（[更新内容](../../whats-new.md)）。_

故事可以在 `*.stories.svelte` 文件中用 Svelte 标记编写，语法与 Storybook 11 的 Svelte CSF 相同。`<script module>` 中的 `defineMeta()` 描述组件并返回 `Story`，每个 `<Story>` 元素就是一个故事：

```svelte file=src/components/CounterMarkup.stories.svelte
<script module lang="ts">
  import { type Args, defineMeta } from '@soroe/soroe/svelte';
  import { expect, fn } from '@soroe/soroe/test';

  import Counter from './Counter.svelte';

  /** Counts clicks. */
  const { Story } = defineMeta({
    title: 'Components/Counter in Svelte',
    component: Counter,
    tags: ['autodocs'],
    args: { label: 'Clicks', onchange: fn() },
  });
</script>

{#snippet twice(args: Args<typeof Story>)}
  <Counter {...args} />
  <Counter {...args} />
{/snippet}

<Story name="Default" />

<!-- Shown in the docs, above the story. -->
<Story
  name="Big steps"
  args={{ step: 10 }}
  play={async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onchange).toHaveBeenCalledWith(10);
  }}
/>

<Story name="Two of them" template={twice} />

<Story name="Fixed markup" asChild>
  <p>Not affected by args</p>
</Story>
```

- `<Story>` 接受 `name` 或 `exportName`，以及故事的注解（`args`、`play`、`parameters`、`tags` 等）。`name`、`exportName` 和 `tags`，以及 meta 的 `title`、`id` 和 `tags` 都必须是字面量，因为建立索引时
  不会运行文件。
- 子内容会传给组件。使用 `asChild` 时，子内容就是整个故事。`template` snippet 可以作为 prop 传入，也可以写在 `<Story>` 内部，它接收 `args` 和故事上下文。meta 的 `render` 是供没有自己的 snippet 的
  故事使用的 snippet。
- `play` 函数可以看到屏幕上组件的状态。如果 `args` 读取了会变化的状态，控件会随之更新。
- 文档中显示的代码是你所写的标记，并填入了当前的 args。

使用 [CSF Factories](../../writing-stories/csf-factories.md) 时，从 `preview.meta()` 获取 `Story`。它的故事还可以用 `extend` 按名称扩展同一文件中的另一个故事。请在预览文件中使用
`@soroe/soroe/svelte` 的 `definePreview`：

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe/svelte';

export default definePreview({ parameters: { layout: 'centered' } });
```

```svelte file=src/components/CounterFactory.stories.svelte
<script module lang="ts">
  import preview from '../../.soroe/preview';
  import Counter from './Counter.svelte';

  const { Story } = preview.meta({ component: Counter, args: { label: 'Clicks' } });
</script>

<Story name="Big steps" args={{ step: 10 }} />
<Story name="Big and renamed" extend="Big steps" args={{ label: 'Tens' }} />
```

不支持 Storybook 11 已移除的语法（`<Meta>`、`<Template>`、`let:args`）。[Vitest 插件](../../writing-tests/integrations/vitest.md)会跳过这些文件，请用 `soroe test` 测试它们。

## 用 TypeScript 编写故事 {#writing-stories-in-typescript}

args 作为响应式 props 传入，因此更改控件后组件仍保留其状态。`render` 函数返回 `{ Component, props }`：

```ts file=src/components/Counter.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import Counter from './Counter.svelte';

type Args = { label: string; step: number; onchange: (value: number) => void };

const meta: Meta<Args> = {
  title: 'Components/Counter',
  component: Counter,
  args: { label: 'Clicks', step: 1, onchange: fn() },
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const BigSteps: Story = {
  render: (args) => ({ Component: Counter, props: { ...args, step: 10 } }),
};
```

装饰器也可以返回 `{ Component, props }`。该组件以 `children` snippet 的形式接收故事，用 `{@render children()}` 放置它。

<!-- translated from: 8f93047e3253 -->
