# TanStack Router と TanStack Start

_0.1.0-alpha.5 より後に追加（[新着情報](../../whats-new.md)）。_

TanStack Router や TanStack Start のアプリの React コンポーネントを、ストーリーごとの TanStack Router の中で描画します。Start のサーバーで
動く処理はモックになります。Storybook の `@storybook/tanstack-react` を移植したもので、パラメーターも同じです。
[Vite の設定](../../configure/vite.md)が必要ですが、これらのアプリには初めからあります。

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { tanstackReact } from '@soroe/soroe/tanstack-react';

export default defineConfig({ ...tanstackReact(), stories: ['src/**/*.stories.tsx'] });
```

Storybook の `main.ts` と同じ `framework: '@storybook/tanstack-react'` と書いても、同じ設定になります。`bunfig.toml` は要りません。

## ストーリーのルーター {#the-router-of-a-story}

ストーリーごとに、メモリー上の履歴を持つ新しいルーターを作ります。`@tanstack/react-router` のフックとコンポーネント（`Link`、
`useNavigate`、`useParams`、`useSearch` など）は、どのストーリーでも準備なしで使えます。ルーターの内容は
`parameters.tanstack.router` に書きます。

| パラメーター       | 設定する内容                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `route`            | アプリのルート（ルートファイルの `Route`）、`routeTree` 全体、またはオプションだけの `{ path, loader, … }`                     |
| `path`             | 開く URL のパス。省略すると `route` のパス                                                                                     |
| `params`           | パスのパラメーターの値。`/users/$userId` なら `{ userId: '42' }`                                                               |
| `query`            | 検索パラメーター                                                                                                               |
| `routeOverrides`   | ルートのオプションを置き換える値。ルートの id ごとに `{ '/about': { loader: () => … } }` と書く。ルートツリーの根は `__root__` |
| `context`          | ルーターのコンテキスト、または関数 `({ storyContext }) => context`                                                             |
| `useRouterContext` | ルーターに渡すコンテキストを返すフック。ストーリーのデコレーターの内側で動くので、プロバイダーの値を読める                     |

ルートファイル 1 つを対象にしたストーリーは、そのルートを表示します。ルートがアプリのツリーにつながっていれば、親のレイアウトの中に
表示します。ストーリーに独自の `component` があれば、ルートのコンポーネントの代わりにそれを描画します。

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

URL だけが必要なコンポーネントには、オプションだけを書きます。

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

最初の `beforeLoad` と `loader` はストーリーを描画する前に実行を終えています。そのため、データは最初の描画でも `play` でも使えます。

ストーリーのルートから離れるナビゲーションは実行しません。Actions パネルに `navigate` として、`{ to, from }` と一緒に表示します。同じルートの
検索パラメーターとハッシュは、通常どおり変わります。

`useNavigate`、`useRouter`、`useParams`、`useSearch`、`useLocation`、`useLoaderData` など `@tanstack/react-router` のフックは、本物を包んだ
スパイです。ストーリーでは呼び出しを検証できるほか、`mocked(useParams).mockReturnValue(...)` で別の値を返すようにもできます。

## TanStack Start {#tanstack-start}

Start はサーバーのコードをサーバーへの呼び出しにコンパイルします。カタログにはサーバーがないので、ファイルをまとめるときにそのコードを、
それだけが使っていたインポートごと取り除きます。

| アプリでの書き方                                                | カタログでの扱い                                                                   |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `createServerFn().handler(fn)`                                  | スパイになる。`fn` はバンドルに入らない                                            |
| `createServerOnlyFn(fn)`、`createIsomorphicFn().server(fn)`     | スパイになる                                                                       |
| `createClientOnlyFn(fn)`、`createIsomorphicFn().client(fn)`     | `fn` を実行するスパイになる                                                        |
| `createMiddleware().server(fn)`                                 | 取り除く                                                                           |
| ルートの `server: { handlers }`                                 | 取り除く                                                                           |
| `*.server.ts` のファイルと `.server` フォルダの中のファイル     | どの export も、呼ぶとエラーを投げるスパイになる                                   |
| `getCookie`、`setCookie`、`getRequestHeader`、`useSession` など | 1 つのリクエストを扱うスパイになる。値はメモリーに持ち、ストーリーごとに初期化する |

サーバー関数の戻り値はストーリーの `beforeEach` で指定します。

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

Start のサーバー用モジュールは `@soroe/soroe/tanstack-react/start` から、ルーターは `@soroe/soroe/tanstack-react/react-router` からインポート
できます。`@storybook/tanstack-react/start` と `/react-router` に当たります。

**未対応**

- `src/routeTree.gen.ts` は TanStack のプラグインが生成しますが、そのプラグインはカタログでは動きません。`routeTree` や、それを必要とする
  ルートファイルをストーリーでインポートする前に、アプリの `dev` か `build` を一度実行してください。
- TanStack Start の React Server Components（`@tanstack/react-start/rsc`）。
- Vite の設定がないプロジェクト（Rspack、Webpack）と、Solid や Vue のルーター。
- [Node の Vitest](../../writing-tests/integrations/vitest.md)での実行。`soroe test` は使えます。
- ルートツリーの根のルートの `shellComponent`（`<html>` のドキュメント）は、Storybook と同じく取り除きます。カタログには独自のドキュメントがあるためです。

<!-- translated from: 4a6bff7b1033 -->
