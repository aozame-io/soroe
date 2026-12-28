# SvelteKit

SvelteKit 项目的 Svelte 组件会在带有模拟 `$app/*` 模块的环境中渲染。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { sveltekit } from '@soroe/soroe/sveltekit';

export default defineConfig({ ...sveltekit(), title: 'Sample Blog' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/sveltekit/plugin"]
```

该插件编译 `.svelte` 文件，并替换 `$app/navigation`、`$app/state`、`$app/stores`、`$app/environment`、`$app/env`、`$app/manifest`、`$app/paths` 和 `$app/forms`。它会解析 `$lib` 和 `svelte.config.js` 的
`kit.alias` 条目，包括 SvelteKit 的 `'name/*': 'path/*'` 形式。`$env/static/public` 和 `$env/dynamic/public` 由 `.env` 中的 `PUBLIC_*` 变量生成；导入 `$env/*/private` 会有意使构建失败，以免机密信息
进入目录。

在 SvelteKit 3 中，`$app/env/public` 包含 `src/env.ts` 声明为 `public` 的变量，并用其 `schema` 检查。值取自构建时（或开发服务器首次读取时）。`$app/env/private` 和 `$app/server` 会使构建失败：请模拟
导入它们的模块。

`static/`（`kit.files.assets`）中的文件从根路径提供，优先级低于你自己的 `staticDirs`。

与 Storybook 11 一样，模拟在故事的 `beforeEach` 中设置（没有 `parameters.sveltekit`，设置它会报错），并且每个模拟在每个故事之前都会恢复默认值：

- `$app/state` 的 `page`、`navigating` 和 `updated` 是可写的。
- `$app/navigation` 的所有函数都是间谍函数，在“操作”面板中显示为 `$app/navigation::goto` 等。点击链接不会导航，而是调用 `@soroe/soroe/sveltekit/navigation.mock` 的 `link`。新窗口
  （`target="_blank"`）、`download` 链接，以及按住修饰键或用鼠标中键的点击，则交给浏览器处理。
- `use:enhance` 处理 `method="post"` 的表单：它不访问服务器，而是调用 `@soroe/soroe/sveltekit/forms.mock` 的 `formAction`，然后按照 SvelteKit 的流程处理结果（成功时重置表单并执行 `refreshAll()`、
  更新 `page.form` / `page.status`、重定向时执行 `goto`、更新 `page.error`）。
- `afterNavigate` 在挂载后调用一次；`setAfterNavigate()` 设置它所接收的导航。

```svelte file=src/lib/Subscribe.svelte
<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';

  let message = $state('');
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ result }) => {
      message = result.type === 'success' ? 'Subscribed' : 'Something went wrong';
    }}
>
  <input name="email" type="email" aria-label="Email" />
  <button>Subscribe</button>
  {#if message}<p role="status">{message}</p>{/if}
  <small>{page.url.pathname}</small>
</form>
```

```ts file=src/lib/Subscribe.stories.ts
import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';
import { formAction } from '@soroe/soroe/sveltekit/forms.mock';
import { expect } from '@soroe/soroe/test';

import Subscribe from './Subscribe.svelte';

const meta = {
  component: Subscribe,
  beforeEach: () => {
    page.url = new URL('/newsletter', globalThis.location.origin);
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'a@example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Subscribed');
    await expect(formAction).toHaveBeenCalledOnce();
  },
};

export const Failure: Story = {
  beforeEach: () => {
    formAction.mockResolvedValue({ type: 'failure', status: 400 });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Something went wrong');
  },
};
```

故事也可以在 `*.stories.svelte` 文件中[用 Svelte 编写](./svelte.md#writing-stories-in-svelte)。请从 `@soroe/soroe/svelte` 导入 `defineMeta`。

## 文档页 {#docs-pages}

文档页中的故事共用一个文档，因此也共用一组 `$app/*` 模拟。如果某个故事在 `beforeEach` 中设置了模拟，而页面还显示其他故事，那么与 Storybook 一样，对于会显示错误状态的故事，页面会改为显示
`SvelteKitMocksSharedOnDocsPageError`。请在 iframe 中渲染该文件的故事，这样每个故事都有自己的模拟：

```ts file=src/lib/Subscribe.docs.stories.ts
import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';

import Subscribe from './Subscribe.svelte';

const meta = {
  component: Subscribe,
  tags: ['autodocs'],
  parameters: { docs: { story: { inline: false, height: '120px' } } },
} satisfies Meta;

export default meta;

export const Newsletter: StoryObj<typeof meta> = {
  beforeEach: () => {
    page.url = new URL('/newsletter', globalThis.location.origin);
  },
};
```

完整的项目位于 [`examples/sveltekit`](../../../../examples/sveltekit)。

## 限制 {#limitations}

- `beforeNavigate`、`onNavigate` 和 `snapshot` 接受回调，但从不调用它们。
- 有意拒绝 `$env/*/private`。

<!-- translated from: 19108ad5d6e0 -->
