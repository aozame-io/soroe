# React Router

フレームワークモードの React Router アプリ（`vite.config.ts` に `reactRouter()` があり、ルートを `app/` に置くアプリ）に、プリセットは
要りません。[Vite の設定](../../configure/vite.md)に React Router のプラグインがあれば、ルートモジュールをストーリーで使えます。

- **サーバーのコードを取り除きます。** ルートモジュールの `loader`、`action`、`middleware`、`headers` の export を、それだけが使っていた
  コードとインポートごと取り除きます。React Router がブラウザー向けにする処理と同じです。`clientLoader`、`clientAction`、`meta`、
  `links` などは残ります。
- **サーバー専用のモジュールはスタブになります。** `*.server.ts` のファイルと `.server` フォルダの中のファイルでは、どの export も呼ぶと
  エラーを投げるスパイになります。インポートしているだけのコンポーネントはそのまま描画できます。
- **コンポーネントは props を受け取ります。** デフォルト export、`ErrorBoundary`、`HydrateFallback` は、ストーリーを囲むルーターから
  `loaderData`、`actionData`、`params`、`matches` を受け取ります。

ストーリーを囲むルーターは、同梱の [React Router アドオン](../../addons/bundled/react-router.md)が用意します。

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

ルートの `loader` と `action` はストーリーで渡します。ルートモジュールに書いたものはサーバーで動くコードなので、カタログにはありません。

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

`withRouter` を付けないと、ルートのコンポーネントはストーリーの `args` を props として受け取ります。ルーターのフックや `<Form>` を
使わないページなら、`args: { loaderData: { user: { name: 'Ada' } }, params: { id: '42' } }` だけで描画できます。

## ルートモジュールになるファイル {#which-files-are-route-modules}

`app/routes.ts` に並べたファイル（`@react-router/fs-routes` の `flatRoutes()` で並べたものも含みます）と `app/root.tsx` です。フォルダは
`react-router.config.ts` の `appDirectory` に従います。`routes.ts` を読めないときは、その旨を表示して `app/routes/` の中のファイルを
ルートモジュールとして扱います。

**未対応**

- React Server Components（`unstable_reactRouterRSC`）と、ルートの `ServerComponent` export。
- `./+types/*` のファイルは Soroe では生成しません。`react-router typegen` かアプリの開発サーバーが生成します。
- ルートモジュールを使うストーリーの [Node の Vitest](../../writing-tests/integrations/vitest.md) での実行。この場合は Vite がファイルをまとめますが、
  React Router のプラグインはテストでは動きません。`soroe test` は使えます。
- Remix 2（`@remix-run/dev`）。

<!-- translated from: 13f2d11c0215 -->
