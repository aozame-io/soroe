# React Router

使用框架模式的 React Router 应用（`vite.config.ts` 中有 `reactRouter()`，路由放在 `app/` 中）不需要预设。只要 Soroe 在
[Vite 配置](../../configure/vite.md)中找到 React Router 的插件，路由模块就可以在故事中使用：

- **移除服务器代码。** 路由模块的 `loader`、`action`、`middleware` 和 `headers` 导出，会连同只有它们用到的代码和导入一起移除，与
  React Router 为浏览器所做的处理相同。`clientLoader`、`clientAction`、`meta`、`links` 等会保留。
- **仅限服务器的模块变为桩。** `*.server.ts` 文件以及 `.server` 文件夹中的文件，其每个导出都是一个调用时会抛出错误的 spy。只是导入了
  它们的组件仍然可以渲染。
- **组件会得到 props。** 默认导出、`ErrorBoundary` 和 `HydrateFallback` 会从包裹故事的路由器收到 `loaderData`、`actionData`、`params`
  和 `matches`。

包裹故事的路由器由内置的 [React Router 插件](../../addons/bundled/react-router.md)提供：

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: ['app/**/*.stories.tsx'],
  addons: ['@soroe/soroe/addons/react-router'],
});
```

```tsx nocheck
// app/routes/user.tsx, in app/routes.ts as route('users/:id', 'routes/user.tsx')
import { Form } from 'react-router';

import { findUser, renameUser } from '../lib/db.server';
import type { Route } from './+types/user';

export async function loader({ params }: Route.LoaderArgs) {
  return { user: await findUser(params.id) };
}

export async function action({ params, request }: Route.ActionArgs) {
  const form = await request.formData();
  await renameUser(params.id, String(form.get('name')));
  return { ok: true };
}

export default function User({ loaderData, actionData, params }: Route.ComponentProps) {
  return (
    <Form method="post">
      <h1>
        {loaderData.user.name} ({params.id})
      </h1>
      <input name="name" aria-label="Name" />
      <button>Save</button>
      {actionData?.ok ? <p role="status">Saved</p> : null}
    </Form>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <p role="alert">{error instanceof Error ? error.message : 'Unknown error'}</p>;
}
```

路由的 `loader` 和 `action` 由故事提供：路由模块中写的那些在服务器上运行，所以目录中没有它们。

```tsx nocheck
// app/routes/user.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { reactRouterParameters, withRouter } from '@soroe/soroe/addons/react-router';
import { expect } from '@soroe/soroe/test';

import User, { ErrorBoundary } from './user';

const meta = {
  component: User,
  decorators: [withRouter],
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { id: '42' } },
      routing: {
        path: '/users/:id',
        loader: () => ({ user: { name: 'Ada' } }),
        action: () => ({ ok: true }),
      },
    }),
  },
} satisfies Meta<typeof User>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('Ada (42)')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Saved');
  },
};

export const NotFound: Story = {
  parameters: {
    reactRouter: reactRouterParameters({
      location: { pathParams: { id: '42' } },
      routing: {
        path: '/users/:id',
        loader: () => {
          throw new Error('No such user');
        },
        ErrorBoundary,
      },
    }),
  },
};
```

不使用 `withRouter` 时，路由组件会把故事的 `args` 作为 props。因此，不使用路由器的钩子或 `<Form>` 的页面，只凭
`args: { loaderData: { user: { name: 'Ada' } }, params: { id: '42' } }` 就能渲染。

## 哪些文件是路由模块 {#which-files-are-route-modules}

`app/routes.ts` 列出的文件（包括用 `@react-router/fs-routes` 的 `flatRoutes()` 列出的文件），以及 `app/root.tsx`。文件夹取自
`react-router.config.ts` 的 `appDirectory`。无法读取 `routes.ts` 时，Soroe 会给出提示，并把 `app/routes/` 中的文件当作路由模块。

**尚未支持：**

- React Server Components（`unstable_reactRouterRSC`）以及路由的 `ServerComponent` 导出。
- `./+types/*` 文件由 `react-router typegen`（或应用的开发服务器）生成，Soroe 不生成。
- 在 [Node 上的 Vitest](../../writing-tests/integrations/vitest.md) 中使用路由模块：那里由 Vite 负责打包，而 React Router 自己的插件在测试中
  不运行。`soroe test` 可以使用。
- Remix 2（`@remix-run/dev`）。

<!-- translated from: 13f2d11c0215 -->
