# ネットワークリクエストのモック

_同梱のアドオンは 0.0.2 より後に追加（[新着情報](../../whats-new.md)）。0.0.2 では
[そのバージョンのページ](https://github.com/aozame-io/soroe/blob/v0.0.2/docs/writing-stories/mocking-data-and-modules/mocking-network-requests.md)に
従ってください。_

自分でデータを取得するコンポーネントは、コンポーネントを変えずに、ストーリーの中でリクエストへの応答を用意します。Soroe は本物の
[Mock Service Worker](https://mswjs.io/)（MSW。2.8 以降か 3）を、[msw-storybook-addon](https://github.com/mswjs/msw-storybook-addon) と
同じ API の同梱アドオンから使います。

## MSW を準備する {#set-up-msw}

MSW を入れ、その service worker のスクリプトを静的フォルダに置きます。

```sh
bun add -d msw
bunx msw init public
```

そのフォルダを配信する設定を書き、アドオンを登録します。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  // mockServiceWorker.js must end up at the root of the catalog, next to iframe.html
  staticDirs: ['public'],
  addons: ['@soroe/soroe/addons/msw'],
});
```

プレビューファイルで、アドオンのローダーから worker を起動します。

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';

const preview: Preview = { loaders: [mswLoader()] };
export default preview;
```

[CSF Factories](../csf-factories.md) では、代わりにアドオンのデフォルトエクスポート（`addonMsw()`）を
`definePreview({ addons: [...] })` で使います。

```ts nocheck
import { definePreview } from '@soroe/soroe';
import addonMsw from '@soroe/soroe/addons/msw';

export default definePreview({ addons: [addonMsw()] });
```

この場合、ストーリーでは `beforeEach({ msw }) { msw.use(...) }` でハンドラーを足します。この書き方は `mswLoader()` と一緒でも使えます。

カタログを閉じても、worker はブラウザーに登録されたまま残ります。次に開いたページがすぐに使えるようにするためです。
モックするストーリーがない間は、リクエストをすべてそのまま通します。登録を消すには Chrome の DevTools の
**Application > Service workers** を使います。

### msw-storybook-addon から移る {#coming-from-msw-storybook-addon}

インポートの `msw-storybook-addon` を `@soroe/soroe/addons/msw` に置き換え（`/csf3`、`/preview`、`/types` もあります）、
パッケージを削除してください。このパッケージは `storybook` を必須の peer dependency にしているため、パッケージマネージャーが
Storybook 全体も入れてしまいます。`addons` のリストの名前はそのままで構いません。

- インポートを変えずに使うには、[互換プラグイン](../../migration.md#6-run-both-side-by-side)を `bunfig.toml` に足します。
  インポートは同梱のアドオンに解決されます。TypeScript は `bunfig.toml` を読まないので、それらのファイルの型検査には引き続き
  パッケージか、tsconfig.json の `paths` の項目が必要です。
- `msw-storybook-addon` のパッケージには MSW 2 が必要ですが、同梱のアドオンは MSW 3 でも動きます。
- Storybook と並べて使うためなどでパッケージが入っている間は、Soroe はそれをそのまま使います。その `addonMsw()` は
  `storybook/internal/csf` をインポートするので、互換プラグインが必要です。

## ハンドラーを書く {#write-handlers}

ハンドラーは `parameters.msw` に、MSW の `http`、`graphql`、`HttpResponse`、`delay` で書きます。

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

`handlers` には、配列か、名前付きの配列をまとめたオブジェクトを書けます。名前を付けると、`user` を設定したストーリーはそのグループだけを
置き換え、meta のほかのグループは残ります。グループを `null` にすると、そのグループを取り除きます。それ以外（GraphQL、`passthrough()`、
`{ once: true }`、WebSocket のハンドラー）は MSW そのものなので、MSW のドキュメントを見てください。

アドオンのローダーがストーリー自身の[ローダー](../loaders.md)より先に worker を起動するので、ストーリーのローダーでもモックしたデータを取得できます。
ハンドラーはストーリーごとにリセットされます。

## Service Worker が使えないとき {#without-a-service-worker}

_0.1.0 より後に追加。_

[sandbox 付きの iframe](../../sharing/embed.md#in-a-sandboxed-iframe) では、ブラウザーが Service Worker を許可しません。その場合、MSW は
ページの中で `fetch` と `XMLHttpRequest` に応答します。ハンドラーは同じものが使われます。次のリクエストは実際のネットワークに送られ、
コンソールでもそのことを知らせます。

- 画像やスタイルシートなど、ブラウザーが自分で読み込むファイル
- 最初のストーリーが表示される前に `fetch` を変数に入れたコードからのリクエスト。モジュールの読み込み時に作られる API クライアントなどです

## bun test で使う {#in-bun-test}

happy-dom には service worker が無いので、代わりに `fetch` をインターセプトして応答します。テストの preload で `msw/browser` を
置き換えれば、アドオンの既定の設定がそのまま動きます。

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

`bun test` では、MSW 3 の `msw/node` の `setupServer()` は動きません。Bun の `fetch` を検知できなくなったためです（MSW 3.0.11 と
Bun 1.5.0 で確認）。MSW 3 がこの用途に用意しているのは `defineNetwork` で、MSW はまだ実験的としています。

MSW 2 では `setupServer()` を使い、`@mswjs/interceptors` は使わないでください。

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

`soroe test` は本物のブラウザーで動くので、カタログと同じく service worker を使います。

<!-- translated from: f659d11392ae -->
