# 模拟网络请求

_自带插件是 0.0.2 之后新增的（[更新内容](../../whats-new.md)）。使用 0.0.2 时，请参阅
[该版本的页面](https://github.com/aozame-io/soroe/blob/v0.0.2/docs/writing-stories/mocking-data-and-modules/mocking-network-requests.md)。_

对于自己获取数据的组件，请在故事中响应请求，而不要改动组件。Soroe 使用真正的 [Mock Service Worker](https://mswjs.io/)（MSW，2.8 及以后的
版本，或 3），通过与 [msw-storybook-addon](https://github.com/mswjs/msw-storybook-addon) 具有相同 API 的自带插件接入。

## 设置 MSW {#set-up-msw}

安装 MSW，并把它的 service worker 脚本放入静态文件夹：

```sh
bun add -d msw
bunx msw init public
```

提供该文件夹并注册插件：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  // mockServiceWorker.js must end up at the root of the catalog, next to iframe.html
  staticDirs: ['public'],
  addons: ['@soroe/soroe/addons/msw'],
});
```

然后在预览文件中用插件的加载器启动 worker：

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';

const preview: Preview = { loaders: [mswLoader()] };
export default preview;
```

使用 [CSF Factories](../csf-factories.md) 时，改为在 `definePreview({ addons: [...] })` 中使用插件的默认导出（`addonMsw()`）：

```ts nocheck
import { definePreview } from '@soroe/soroe';
import addonMsw from '@soroe/soroe/addons/msw';

export default definePreview({ addons: [addonMsw()] });
```

之后故事可以在 `beforeEach({ msw }) { msw.use(...) }` 中添加处理程序，这种方式也可以与 `mswLoader()` 一起使用。

关闭目录后，worker 仍会保留在浏览器的注册中，这样下一个页面可以立即使用它。没有故事进行模拟时，它会原样放行所有请求。要移除它，请使用 Chrome DevTools
的 **Application > Service workers**。

### 从 msw-storybook-addon 迁移 {#coming-from-msw-storybook-addon}

把导入中的 `msw-storybook-addon` 换成 `@soroe/soroe/addons/msw`（这里也有 `/csf3`、`/preview` 和 `/types`），然后删除该包。它把
`storybook` 列为必需的 peer dependency，因此包管理器会随之安装整个 Storybook。`addons` 列表中的名称可以保留。

- 要保持导入不变，请在 `bunfig.toml` 中加入[兼容插件](../../migration.md#6-run-both-side-by-side)，它会把这些导入指向自带插件。
  TypeScript 不读取 `bunfig.toml`，因此这些文件的类型检查仍然需要该包，或 tsconfig.json 中的 `paths` 条目。
- 该包需要 MSW 2，而自带插件也支持 MSW 3。
- 只要安装了该包（例如与 Storybook 并行使用时），Soroe 就会原样使用它。它的 `addonMsw()` 会导入 `storybook/internal/csf`，因此需要兼容
  插件。

## 编写处理程序 {#write-handlers}

处理程序写在 `parameters.msw` 中，使用 MSW 自己的 `http`、`graphql`、`HttpResponse` 和 `delay`：

```tsx file=src/components/UserProfile.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { delay, http, HttpResponse } from 'msw';

import { UserProfile } from './UserProfile';

const meta = {
  component: UserProfile,
  args: { userId: '42' },
  parameters: {
    msw: {
      handlers: {
        // A named group: stories can replace or drop just this one
        user: [
          http.get('/api/users/:id', ({ params }) =>
            HttpResponse.json({ id: params['id'], name: 'Ada Lovelace' }),
          ),
        ],
      },
    },
  },
} satisfies Meta<typeof UserProfile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading')).toHaveTextContent('Ada Lovelace');
  },
};

export const Loading: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [
          http.get('/api/users/:id', async () => {
            await delay('infinite');
            return HttpResponse.json({});
          }),
        ],
      },
    },
  },
};

export const ServerError: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [http.get('/api/users/:id', () => new HttpResponse(null, { status: 500 }))],
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Could not load the user');
  },
};
```

`handlers` 可以是数组，也可以是由具名数组组成的对象。使用具名分组时，设置了 `user` 的故事只替换这一组，meta 的其他分组保持不变；把某一组设为
`null` 可以将其移除。其他内容（GraphQL、`passthrough()`、`{ once: true }`、WebSocket 处理程序）都是 MSW 本身的功能，请参阅其文档。

加载器会在故事自己的[加载器](../loaders.md)运行之前启动 worker，因此加载器也能获取模拟数据。处理程序在每个故事之后重置。

## 无法使用 Service Worker 时 {#without-a-service-worker}

_0.1.0 之后新增。_

在[沙盒 iframe](../../sharing/embed.md#in-a-sandboxed-iframe) 中，浏览器不允许使用 Service Worker。此时 MSW 用同样的处理器，在页面内部响应
`fetch` 和 `XMLHttpRequest`。以下请求仍会发往真实网络，控制台也会提示：

- 图片、样式表等由浏览器自行加载的文件
- 在显示第一个故事之前就把 `fetch` 存入变量的代码发出的请求，例如在模块加载时创建的 API 客户端

## 在 bun test 中使用 {#in-bun-test}

happy-dom 没有 service worker，因此改为拦截 `fetch` 来响应请求。在测试的 preload 中替换 `msw/browser`，插件的默认设置就可以照常使用：

```sh
bun add -d @mswjs/interceptors
```

```ts file=msw-node.ts
import { mock } from 'bun:test';

import { FetchInterceptor } from '@mswjs/interceptors/fetch/web';
import type { AnyHandler } from 'msw';
import { defineNetwork, InterceptorSource } from 'msw/experimental';

await mock.module('msw/browser', () => ({
  setupWorker: (...handlers: AnyHandler[]) => {
    const network = defineNetwork({
      // `as never`: the browser build's types and the Node ones MSW expects are declared separately
      sources: [new InterceptorSource({ interceptors: [new FetchInterceptor() as never] })],
      handlers,
      onUnhandledFrame: 'bypass',
      context: { quiet: true },
    });
    return Object.assign(network, {
      start: () => network.enable(),
      stop: () => network.disable(),
    });
  },
}));
```

```toml
[test]
preload = ["./happydom.ts", "./msw-node.ts"]
```

使用 MSW 3 时，`msw/node` 的 `setupServer()` 在这里不起作用：它不再能捕获 Bun 的 `fetch`（用 MSW 3.0.11 和 Bun 1.5.0 验证）。MSW 3 为此提供的是
`defineNetwork`，但 MSW 仍称其为实验性功能。

使用 MSW 2 时，请使用 `setupServer()`，并去掉 `@mswjs/interceptors`：

```ts nocheck
import { mock } from 'bun:test';

await mock.module('msw/browser', async () => {
  const { setupServer } = await import('msw/node');
  return {
    setupWorker: (...handlers: Parameters<typeof setupServer>) => {
      const server = setupServer(...handlers);
      return Object.assign(server, {
        start: () => {
          server.listen({ onUnhandledRequest: 'bypass' });
          return Promise.resolve(undefined);
        },
        stop: () => {
          server.close();
        },
      });
    },
  };
});
```

`soroe test` 在真实浏览器中运行，因此与目录一样使用 service worker。

<!-- translated from: f659d11392ae -->
