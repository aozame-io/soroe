# React Router

React Router 插件在 React Router 的内存路由器中渲染 React 故事，并在 **React Router** 面板中记录发生的事件。它移植自社区插件
`storybook-addon-remix-react-router`，装饰器、parameters 和辅助函数都相同。你的项目中需要有 `react-router` 7 或 8。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/react-router'] });
```

对于使用 React Router 框架模式的应用，路由模块也可以在故事中使用：参见
[React Router](../../get-started/frameworks/react-router.md)。

与原插件一样，`withRouter` 需要显式启用。请将它添加到需要路由器的故事、组件或整个项目，并在 `parameters.reactRouter` 中描述路由器：

```tsx file=src/UserPage.tsx
import { Link, useLoaderData, useParams } from 'react-router';

export function UserPage() {
  const { userId } = useParams();
  const user = useLoaderData<{ name: string }>();
  return (
    <section>
      <h1>
        {user.name} ({userId})
      </h1>
      <Link to="?tab=about">About</Link>
    </section>
  );
}
```

```tsx file=src/UserPage.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';

import { UserPage } from './UserPage';

const meta: Meta<typeof UserPage> = {
  component: UserPage,
  decorators: [withRouter],
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { userId: '42' }, searchParams: { tab: 'posts' } },
      routing: { path: '/users/:userId', loader: () => ({ name: 'Ada' }) },
    }),
  },
};
export default meta;

export const Default: StoryObj<typeof meta> = {};
```

## Parameters {#parameters}

| `parameters.reactRouter` | 作用                                                                                                      |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `routing`                | 路由：路径字符串、路由对象，或它们的列表（`loader`、`action`、`lazy`、`children` 等与 React Router 相同） |
| `location`               | 初始位置：`path`（或接收推断路径的函数）、`pathParams`、`searchParams`、`hash`、`state`                   |
| `navigationHistory`      | 用多个条目代替 `location`；`isInitialLocation: true` 标记起始条目（默认为最后一个）                       |
| `hydrationData`          | 路由器启动时已有的 loader 数据，这样最初的 loader 不会运行                                                |
| `future`                 | React Router 的 `future` 标志                                                                             |
| `fallback`               | 最初的 loader 运行期间显示的内容（默认：“Performing initial data load”）                                  |
| `disable`                | `true` 表示不使用路由器渲染故事                                                                           |

故事会放入标有 `useStoryElement: true` 的路由，或唯一的路由中。没有给出 `location` 时，路径由路由推断。第一版的 parameters（`routePath`、`routeParams`、
`outlet` 等）仍然可用。

## 辅助函数 {#helpers}

与原插件一样，以下函数用于为常见布局构建 `routing`：

| 辅助函数                     | 构建内容                                              |
| ---------------------------- | ----------------------------------------------------- |
| `reactRouterOutlet`          | 故事的路由，并以一个 outlet（元素或路由）作为其 index |
| `reactRouterOutlets`         | 带有多个子路由的故事路由                              |
| `reactRouterNestedOutlets`   | 故事之下层层嵌套的 outlet                             |
| `reactRouterNestedAncestors` | 包裹故事的各级祖先，故事是最深层的 index 路由         |
| `castRouterRoute`            | 由元素或路由得到路由对象                              |
| `reactRouterParameters`      | 原样返回带类型的参数，用于获得 parameters 的代码补全  |

前四个函数都可以把故事自身的路由（路径，或不带 `element` 的路由对象）作为可选的第一个参数。

## 面板 {#the-panel}

![React Router 面板，显示订单页面的三个事件：loader 被调用、loader 完成和故事渲染](../../../images/zh/react-router.webp)

**React Router** 面板按顺序列出：故事渲染的时刻、每次导航、新匹配到的更深层路由，以及 action 或 loader 的每次调用和结果。标签页标题会显示其数量。
**清除**按钮清空列表，选择另一个故事时会重新开始记录。无法发送给管理器的值（函数、类的实例）以简化形式显示。

## 与原插件的区别 {#differences-from-the-original}

- 面板不使用 React：条目显示为可以展开的文本，而不是对象查看器。
- `withRouter` 是普通的装饰器，因此在没有 Storybook 包的项目中也能使用。
- 导航之后，面板中显示的是真实的 URL（`/users/42?tab=about`）。原插件会把 `?` 和 `#` 各重复一次。

<!-- translated from: 6bd8e7528769 -->
