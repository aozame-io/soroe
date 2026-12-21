# メタフレームワーク（Next.js・Astro・Nuxt・SvelteKit）

Next.js・Astro・Nuxt・SvelteKit のプロジェクトの部品を、フレームワークを起動せずにカタログに並べる。動くプロジェクトの例は `examples/nextjs`・`examples/astro`・`examples/nuxt`・`examples/sveltekit`。

## 共通の形

どのフレームワークも 3 つの部品でできている。

1. **設定のプリセット**: `web-catalog.config.ts` で広げる。レンダラー・ストーリーの場所・公開してよい環境変数（`define`）が入る。

   ```ts
   import { defineConfig } from 'web-catalog';
   import { nextjs } from 'web-catalog/nextjs';

   export default defineConfig({ ...nextjs(), title: 'Acme Store' });
   ```

2. **Bun のバンドラープラグイン**: `bunfig.toml` の `[serve.static] plugins` に書く。フレームワークのモジュール（`next/link`・`$app/navigation`・`#imports` など）をモックに差し替え、エイリアス（`@/`・`~/`・`$lib`）を解決する。dev サーバーも `build` もここを読むので、**dev はプロジェクトのディレクトリで起動する**。

   ```toml
   [serve.static]
   plugins = ["web-catalog/nextjs/plugin"]
   ```

3. **レンダラー**: React・Vue・Svelte のレンダラーを薄く包んだもの。ストーリーに入るたびに `parameters.<フレームワーク>` をモックに渡す。デコレーターは要らない。

モックの関数（`router.push`・`navigateTo`・`goto`・`revalidatePath` など）はスパイで、呼ばれると Actions に出る。ストーリーを替えると呼び出しの記録は消える。play では `getRouter().push.mock.calls` のように確かめられる。

web-catalog を symlink（workspaces・`npm link`・`file:`）で入れても、フレームワークのプラグインが web-catalog 側のレンダラーとモックから読む `react`・`vue`・`svelte` などをプロジェクトのものに向けるので、React や Vue が 2 つにならない。

型は、プロジェクトの tsconfig の `paths` で `next/*` などをモックに向けるか、フレームワーク本体を入れて本物の型を使う。

## Next.js

```ts
import { nextjs } from 'web-catalog/nextjs'; // web-catalog.config.ts
```

```toml
[serve.static]
plugins = ["web-catalog/nextjs/plugin", "bun-plugin-tailwind"] # Tailwind を使うなら
env = "NEXT_PUBLIC_*"                                           # dev で process.env.NEXT_PUBLIC_* を埋め込む
```

- 差し替えるモジュール: `next/image`・`next/legacy/image`・`next/link`・`next/navigation`・`next/router`・`next/compat/router`・`next/head`・`next/script`・`next/dynamic`・`next/headers`・`next/cache`・`next/form`・`next/font/google`・`next/font/local`・`server-only`・`client-only`
- `next/font/google` は Google Fonts の `<link>` を入れ、`className`・`style.fontFamily`・`variable` を返す。ネットに出したくないときは `WEB_CATALOG_GOOGLE_FONTS=off`
- CSS Modules（`*.module.css`）、`@/` などの tsconfig の `paths`、`.env` の `NEXT_PUBLIC_*` が使える
- 非同期のサーバーコンポーネントは、ストーリーの `component` に直接置けば待ってから描く

| parameters          | 中身                                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `nextjs.navigation` | App Router の `{ pathname, query, segments }`。`usePathname`・`useSearchParams`・`useParams`・`useSelectedLayoutSegment(s)` が読む |
| `nextjs.router`     | Pages Router の `{ pathname, query, asPath }`                                                                                      |
| `nextjs.headers`    | `headers()` が返す値                                                                                                               |
| `nextjs.cookies`    | `cookies()` が返す値                                                                                                               |
| `nextjs.draftMode`  | `draftMode().isEnabled`                                                                                                            |

できないこと:

- 入れ子の非同期サーバーコンポーネント。待てるのはストーリーの `component` の 1 段だけ
- Server Actions はモックしない。`action` に関数を渡すストーリーで代える
- 画像の静的インポート（`import logo from './logo.png'` の `logo.src`）。`public/` に置いてパスで書く
- PostCSS と Tailwind v3。Tailwind は v4 と `bun-plugin-tailwind` を使う
- Bun 1.5.0 の dev サーバーは HMR のときに CSS Modules の default import を落とす。dev のときだけプラグインが CSS Modules を自前で変換して回避している（`web-catalog/plugins/css-modules`）

## Astro

```ts
import { astro } from 'web-catalog/astro';

export default defineConfig({ ...astro({ islands: 'react' }) });
```

```toml
[serve.static]
plugins = ["web-catalog/astro/plugin"]
```

- `.astro` はサーバー側で Astro の Container API（`experimental_AstroContainer`）に描かせ、HTML をカタログに差し込む。args は props、`args.slots` は名前つきスロットに入る HTML
- Controls で args を変えると描き直し、`.astro` を保存すると HMR で描き直す
- アイランド（React・Preact・Vue の部品）は `islands` のレンダラーで普通のストーリーにできる。`.astro` の中のアイランドは Astro の React などのインテグレーションがあればサーバーで描く
- `astro` と `@astrojs/compiler` を任意の peer 依存として使う。`import.meta.env.PUBLIC_*` は `.env` から埋め込む
- 静的ビルドでは各ストーリーの最初の args の HTML を前もって描いて `astro/` に置く

できないこと:

- `.astro` の中の `<script>` とアイランドの hydration（`client:*`）は動かない。アイランドはサーバーで描いた HTML だけ。操作を確かめたいときはアイランドの部品のストーリーを書く
- `astro:content` などの仮想モジュール。`astro:assets` だけは `<Image>` を素の `<img>` として扱う
- frontmatter での画像のインポート。`public/` に置いてパスで書く
- 静的ビルドで Controls を変えても描き直せない（サーバーがいない）。最初の args の HTML だけが入る

## Nuxt

```ts
import { nuxt } from 'web-catalog/nuxt';
```

```toml
[serve.static]
plugins = ["web-catalog/nuxt/plugin"]
```

- `.vue` の変換に加えて、Nuxt の自動インポートを再現する: Vue の API、`useRoute`・`useRouter`・`navigateTo`・`useFetch`・`useAsyncData`・`$fetch`・`useState`・`useCookie`・`useRuntimeConfig`・`useHead` など、`composables/`・`utils/` の関数、`components/` の部品（`product/ProductCard.vue` は `<ProductCard>`）
- `#imports`・`#app`・`#components` と `~/`・`@/`・`~~/`・`@@/` を解決する。`app/` があればそこを源のディレクトリにする（Nuxt 4）
- `<NuxtLink>`・`<ClientOnly>`・`<NuxtImg>`・`<NuxtPage>`・`<NuxtLayout>` などの組み込み部品がある
- `await useFetch()` を使う部品も描ける（ストーリーを `<Suspense>` で包む）

| parameters           | 中身                                                                     |
| -------------------- | ------------------------------------------------------------------------ |
| `nuxt.route`         | `useRoute()` の `{ path, query, params, hash, name }`                    |
| `nuxt.fetch`         | URL → 応答。`useFetch`・`$fetch` が引く。書いていない URL はエラーにする |
| `nuxt.state`         | `useState(key)` の初期値                                                 |
| `nuxt.cookies`       | `useCookie(name)` の初期値                                               |
| `nuxt.runtimeConfig` | `useRuntimeConfig()`                                                     |
| `nuxt.appConfig`     | `useAppConfig()`                                                         |

できないこと:

- 自動インポートは単語の照合で決める（unimport のような構文解析ではない）。同じ名前のローカル変数があるとそちらが勝つ
- `nuxt.config` は読まない。`runtimeConfig` などは parameters に書く
- 本物の API は呼ばない（`useFetch` はすべて `nuxt.fetch` から返す）
- レイヤーと Nuxt モジュール

## SvelteKit

```ts
import { sveltekit } from 'web-catalog/sveltekit';
```

```toml
[serve.static]
plugins = ["web-catalog/sveltekit/plugin"]
```

- `.svelte` の変換に加えて、`$app/navigation`・`$app/state`・`$app/stores`・`$app/environment`（`$app/env`）・`$app/paths`・`$app/forms` をモックに差し替える
- `$lib` と `svelte.config.js` の `kit.alias` を解決する
- `$env/static/public`・`$env/dynamic/public` は `.env` の `PUBLIC_*` から作る。`$env/*/private` はビルドエラーにする（秘密をカタログに出さない）

モックは Storybook 11 の `@storybook/sveltekit` と同じく、ストーリーの `beforeEach` で設定する（`parameters.sveltekit` は廃止。書くとエラー）。どのモックもストーリーの前に既定に戻る。

```ts
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { formAction } from 'web-catalog/sveltekit/forms.mock';
import { link, setAfterNavigate } from 'web-catalog/sveltekit/navigation.mock';
import { expect, mocked } from 'web-catalog/test';

export const Failure: Story = {
  beforeEach: () => {
    page.url = new URL('/newsletter', location.origin); // page・navigating・updated は書ける
    formAction.mockResolvedValue({ type: 'failure', status: 400 }); // use:enhance の結果
    setAfterNavigate({ type: 'link' }); // afterNavigate が受け取る遷移
    mocked(goto).mockImplementation(async () => {});
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: '設定' }));
    await expect(link).toHaveBeenCalledWith('/settings', expect.anything());
  },
};
```

- `$app/navigation` の関数はすべてスパイ。`goto` などは `$app/navigation::goto` の名前で Actions に出る
- リンクのクリックは遷移せず `link` を呼ぶ。新しい窓（`target="_blank"`）・`download`・修飾キーや中ボタンのクリックはブラウザに任せる。Docs ページでは各ストーリーの中のリンクだけ
- `use:enhance` は `method="post"` のフォームだけ扱い、サーバーの代わりに `formAction` を呼ぶ。結果で SvelteKit と同じ流れ（成功ならフォームを戻して `refreshAll()`、`page.form` / `page.status`、リダイレクトは `goto`、エラーは `page.error`）
- `afterNavigate` はマウントの後に 1 回だけ呼ばれる。`beforeNavigate`・`onNavigate`・`snapshot` は呼ばれない

できないこと:

- Docs ページで、モックを設定する複数のストーリーが同じモックを共有する（Storybook は `SvelteKitMocksSharedOnDocsPageError` を出す。web-catalog はまだ出さない）
- `static/` は自動では配らない。`staticDirs: ['static']` と書く
- `$env/*/private`（意図して止めている）
