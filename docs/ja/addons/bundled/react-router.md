# React Router

React Router アドオンは、React のストーリーを React Router のメモリールーターの中で描画し、そこで起きたことを
**React Router** パネルに記録します。コミュニティ製アドオン `storybook-addon-remix-react-router` の移植で、
デコレーター・parameters・ヘルパーは同じです。プロジェクトに `react-router` 7 か 8 が必要です。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/react-router'] });
```

React Router のフレームワークモードのアプリでは、ルートモジュールもストーリーで使えます。
[React Router](../../get-started/frameworks/react-router.md) を参照してください。

元のアドオンと同じく、`withRouter` は自分で付けます。ルーターが必要なストーリー・コンポーネント・プロジェクト全体の
どれかに追加し、`parameters.reactRouter` でルーターを設定します。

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

| `parameters.reactRouter` | 働き                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `routing`                | ルート。パスの文字列、ルートオブジェクト、またはそのリスト（`loader`、`action`、`lazy`、`children` などは React Router と同じ） |
| `location`               | 最初の location: `path`（または推定されたパスを受け取る関数）、`pathParams`、`searchParams`、`hash`、`state`                    |
| `navigationHistory`      | `location` の代わりに複数の履歴を渡す。`isInitialLocation: true` を付けた項目から始まる（既定は最後の項目）                     |
| `hydrationData`          | ルーターが最初から持つローダーのデータ。最初のローダーは実行されない                                                            |
| `future`                 | React Router の `future` フラグ                                                                                                 |
| `fallback`               | 最初のローダーの実行中に表示するもの（既定は「Performing initial data load」）                                                  |
| `disable`                | `true` ならルーター無しでストーリーを描画する                                                                                   |

ストーリーは、`useStoryElement: true` を付けたルートに入ります。ルートが 1 つだけなら、そのルートに入ります。`location` が無いときは、
ルートからパスを推定します。初期バージョンの parameters（`routePath`、`routeParams`、`outlet` など）も使えます。

## ヘルパー {#helpers}

次のヘルパーは、よくあるレイアウトの `routing` を組み立てます。元のアドオンにあるものと同じです。

| ヘルパー                     | 作るもの                                                                   |
| ---------------------------- | -------------------------------------------------------------------------- |
| `reactRouterOutlet`          | ストーリーのルートと、その index になる outlet 1 つ（要素かルート）        |
| `reactRouterOutlets`         | ストーリーのルートと、複数の子ルート                                       |
| `reactRouterNestedOutlets`   | ストーリーの下に入れ子になった outlet                                      |
| `reactRouterNestedAncestors` | ストーリーを囲む祖先。ストーリーは最も深い index ルートになる              |
| `castRouterRoute`            | 要素かルートから作るルートオブジェクト                                     |
| `reactRouterParameters`      | 引数を型付きでそのまま返す。エディターで parameters の補完を使うためのもの |

最初の 4 つは、省略できる第 1 引数としてストーリー自身のルート（パス、または `element` の無いルートオブジェクト）を
受け取ります。

## パネル {#the-panel}

![React Router パネル。タスクのページの 3 つのイベント（ローダーの呼び出し、ローダーの完了、ストーリーの描画）が並んでいる](../../../images/ja/react-router.webp)

**React Router** パネルには、ストーリーの描画、画面遷移、より深いルートへの新しいマッチ、action や loader の
呼び出しと結果が、起きた順に並びます。タブの見出しには件数が出ます。**クリア**で一覧を空にでき、別のストーリーを選ぶと
一覧も新しくなります。マネージャーに送れない値（関数、クラスのインスタンス）は、簡略な形で表示します。

## 元のアドオンとの違い {#differences-from-the-original}

- パネルは React を使っていません。記録は、オブジェクトインスペクターではなく展開できるテキストで表示します。
- `withRouter` は普通のデコレーターなので、Storybook のパッケージが無いプロジェクトでも動きます。
- 画面を移ったあと、パネルには実際の URL（`/users/42?tab=about`）が出ます。元のアドオンでは `?` と `#` が 2 つずつ付きます。

<!-- translated from: af7d20d634aa -->
