# TanStack Router 和 TanStack Start

_0.1.0-alpha.5 之后新增（[更新内容](../../whats-new.md)）。_

TanStack Router 或 TanStack Start 应用中的 React 组件，会在各自的 TanStack Router 中渲染，在 Start 的服务器上运行的内容会被模拟。它移植自
Storybook 的 `@storybook/tanstack-react`，参数也相同。它需要 [Vite 配置](../../configure/vite.md)，而这些应用本来就有。

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { tanstackReact } from '@soroe/soroe/tanstack-react';

export default defineConfig({ ...tanstackReact(), stories: ['src/**/*.stories.tsx'] });
```

像 Storybook 的 `main.ts` 那样写 `framework: '@storybook/tanstack-react'`，效果相同。不需要 `bunfig.toml`。

## 故事的路由器 {#the-router-of-a-story}

每个故事都会得到一个使用内存历史记录的新路由器。`@tanstack/react-router` 的钩子和组件（`Link`、`useNavigate`、`useParams`、
`useSearch` 等）在任何故事中都无需准备即可使用。路由器由 `parameters.tanstack.router` 描述：

| 参数               | 设置的内容                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `route`            | 应用的一条路由（路由文件的 `Route`）、整个 `routeTree`，或普通的选项：`{ path, loader, … }` |
| `path`             | 要打开的 URL 路径。省略时为 `route` 的路径                                                  |
| `params`           | 路径参数的值：`/users/$userId` 对应 `{ userId: '42' }`                                      |
| `query`            | 查询参数                                                                                    |
| `routeOverrides`   | 按路由 id 替换路由自身选项的值：`{ '/about': { loader: () => … } }`。根路由是 `__root__`    |
| `context`          | 路由器的上下文，或函数 `({ storyContext }) => context`                                      |
| `useRouterContext` | 返回路由器上下文的钩子。它在故事的装饰器内部运行，所以可以读取 provider 的值                |

针对单个路由文件的故事会显示该路由；如果路由挂在应用的路由树上，则显示在其父级的布局中。故事有自己的 `component` 时，它会代替路由的
组件渲染：

```tsx nocheck
// src/routes/about.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { Route } from './about';

const meta = {
  parameters: { tanstack: { router: { route: Route } } },
} satisfies Meta;

export default meta;

export const Page: StoryObj<typeof meta> = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'About' })).toBeVisible();
  },
};
```

只需要 URL 的组件可以使用普通的选项：

```tsx nocheck
// src/components/UserTabs.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserTabs } from './UserTabs';

const meta = {
  component: UserTabs,
  parameters: {
    tanstack: {
      router: {
        route: { path: '/users/$userId', loader: () => ({ name: 'Ada' }) },
        params: { userId: '42' },
        query: { tab: 'posts' },
      },
    },
  },
} satisfies Meta<typeof UserTabs>;

export default meta;

export const Posts: StoryObj<typeof meta> = {};
```

在故事渲染之前，最初的 `beforeLoad` 和 `loader` 已经运行完毕，所以它们的数据在第一帧和 `play` 中都可用。

会离开故事所在路由的导航不会发生。它会以 `navigate` 的名字列在 Actions 面板中，并带有 `{ to, from }`。同一路由的查询参数和哈希会照常变化。

`useNavigate`、`useRouter`、`useParams`、`useSearch`、`useLocation`、`useLoaderData` 等 `@tanstack/react-router` 的钩子是包裹真实钩子的
spy，所以故事可以对它们断言，也可以用 `mocked(useParams).mockReturnValue(...)` 让它们返回别的值。

## TanStack Start {#tanstack-start}

Start 会把服务器代码编译成对其服务器的调用。目录没有服务器，所以打包时会移除这些代码，连同只有它们用到的导入：

| 在应用中                                                    | 在目录中                                                   |
| ----------------------------------------------------------- | ---------------------------------------------------------- |
| `createServerFn().handler(fn)`                              | 一个 spy。`fn` 不会被打包                                  |
| `createServerOnlyFn(fn)`、`createIsomorphicFn().server(fn)` | 一个 spy                                                   |
| `createClientOnlyFn(fn)`、`createIsomorphicFn().client(fn)` | 一个会运行 `fn` 的 spy                                     |
| `createMiddleware().server(fn)`                             | 移除                                                       |
| 路由的 `server: { handlers }`                               | 移除                                                       |
| `*.server.ts` 文件和 `.server` 文件夹中的文件               | 每个导出都是调用时会抛出错误的 spy                         |
| `getCookie`、`setCookie`、`getRequestHeader`、`useSession`… | 针对一个请求的 spy，数据保存在内存中，并在每个故事之前重置 |

故事在 `beforeEach` 中为服务器函数指定返回值：

```tsx nocheck
// src/components/UserCard.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';

import { getUser, UserCard } from './UserCard';

const meta = { component: UserCard, args: { id: '1' } } satisfies Meta<typeof UserCard>;

export default meta;

export const Loaded: StoryObj<typeof meta> = {
  beforeEach: () => {
    mocked(getUser).mockResolvedValue({ name: 'Ada' });
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Ada')).toBeVisible();
    await expect(getUser).toHaveBeenCalledWith({ data: '1' });
  },
};
```

Start 的服务器模块可以从 `@soroe/soroe/tanstack-react/start` 导入，路由器可以从 `@soroe/soroe/tanstack-react/react-router` 导入，对应
`@storybook/tanstack-react/start` 和 `/react-router`。

**尚未支持：**

- `src/routeTree.gen.ts` 由 TanStack 自己的插件生成，而该插件在这里不运行。在故事导入 `routeTree` 或需要它的路由文件之前，请先运行一次应用的
  `dev` 或 `build`。
- TanStack Start 的 React Server Components（`@tanstack/react-start/rsc`）。
- 没有 Vite 配置的项目（Rspack、Webpack），以及 Solid 和 Vue 的路由器。
- [Node 上的 Vitest](../../writing-tests/integrations/vitest.md)：`soroe test` 可以使用。
- 根路由的 `shellComponent`（`<html>` 文档）会像 Storybook 一样被去掉：目录有自己的文档。

<!-- translated from: 4a6bff7b1033 -->
