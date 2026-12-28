# Next.js

Next.js プロジェクト（App Router・Pages Router）のコンポーネントを、Next.js を起動せずにカタログで描画します。プリセットが
React レンダラー、ストーリーの場所、公開用の環境変数を設定し、Bun プラグインが Next.js のモジュールを parameters で操作できる
モックに入れ替えます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { nextjs } from '@soroe/soroe/nextjs';

export default defineConfig({ ...nextjs({ root: import.meta.dir }), title: 'Sample Store' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/nextjs/plugin"]
# On the dev server, inline process.env.NEXT_PUBLIC_* (soroe build reads .env itself)
env = "NEXT_PUBLIC_*"
```

`nextjs({ strictMode: true })` にすると、ストーリーを React の `<StrictMode>` の中で描画します。プリセットは `app/`、`src/`、
`components/`、`ui/` からストーリーを探します。コマンドをどこで起動しても、
プラグインのリストはプロジェクトのフォルダ（`--cwd`）の `bunfig.toml` から読まれます。Tailwind CSS は Next.js と同じく PostCSS プラグインで動きます。同じリストに
`"bun-plugin-tailwind"` を足しても構いません（[スタイルと CSS](../../configure/styling-and-css.md)）。

## next.config {#nextconfig}

`next.config.js`、`.mjs`、`.ts`、`.mts` は、Next.js を起動せずに、Soroe の起動時に読みます（オブジェクト、関数、非同期関数のどれでも構いません）。効果が
あるのは次の設定です。

| 設定                                         | 効果                                                                             |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `env`                                        | コンポーネントの `process.env.*`。`soroe build` は値を埋め込む                   |
| `sassOptions`                                | `additionalData` / `prependData`、`includePaths` と、Sass 自身のオプション       |
| `basePath`                                   | `next/form` の `action` の前に付く（Storybook と同じく、リンクの前には付かない） |
| `trailingSlash`、`skipTrailingSlashRedirect` | `<Link>` の `href`                                                               |
| `images.disableStaticImages`                 | 画像のインポートがただの URL になる。ほかの `images` の設定に効果はない          |
| `publicRuntimeConfig`（Next.js 15 以前）     | `next/config` の `getConfig()` が返すもの                                        |

プリセットは Storybook のフレームワークのオプション `nextConfigPath`（ファイルが別の場所にあるとき）と `image`（どの画像の
インポートを画像オブジェクトにするか）を受け取ります。

```ts nocheck
nextjs({
  nextConfigPath: './apps/web/next.config.ts',
  image: { excludeFiles: ['**/*.svg'] },
});
```

`next.config` を変えたら、開発サーバーを再起動してください。

## モックされるモジュール {#mocked-modules}

`next/link`、`next/image`、`next/legacy/image`、`next/navigation`、`next/router`、`next/compat/router`、`next/head`、
`next/script`、`next/dynamic`、`next/headers`、`next/cache`、`next/form`、`next/config`、`next/font/google`、
`next/font/local`、`server-only`、`client-only` が置き換わります。Storybook と同じく、モックした関数は名前付きの
[スパイ](../../writing-stories/mocking-data-and-modules/mocking-modules.md)です。`beforeEach` で用意し、`play` で検証します。
ルーターの呼び出し、`redirect`、`next/cache` の関数はアクションパネルにも出ます。スパイは `.mock` モジュールから
インポートします。

| モジュール                            | エクスポート                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| `@soroe/soroe/nextjs/navigation.mock` | `next/navigation` と `getRouter()`（`useRouter()` の App Router）                     |
| `@soroe/soroe/nextjs/router.mock`     | `next/router` と `getRouter()`（Pages Router）                                        |
| `@soroe/soroe/nextjs/headers.mock`    | メソッドがスパイになった、書き込める `headers()` と `cookies()`、`draftMode` のスパイ |
| `@soroe/soroe/nextjs/cache.mock`      | スパイになった `revalidatePath`、`revalidateTag`、`unstable_cache` など               |

## ルーティング {#routing}

Storybook と同じく、ストーリーは `parameters.nextjs.appDirectory` が `true` でない限り Pages Router（`next/router`）を使います。
`true` なら App Router（`next/navigation`）を使い、`next/router` はマウントされません。プロジェクトに `app/` フォルダしか
ないなら、プレビューで設定してください。

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { nextjs: { appDirectory: true } },
};

export default preview;
```

```tsx file=src/components/NavLink.tsx
'use client';
import { usePathname, useRouter } from 'next/navigation';

export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <button aria-current={pathname === href ? 'page' : undefined} onClick={() => router.push(href)}>
      {label}
    </button>
  );
}
```

```tsx file=src/components/NavLink.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { getRouter } from '@soroe/soroe/nextjs/navigation.mock';
import { expect } from '@soroe/soroe/test';

import { NavLink } from './NavLink';

const meta = {
  component: NavLink,
  args: { href: '/products', label: 'Products' },
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof NavLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {};

export const Current: Story = {
  parameters: { nextjs: { navigation: { pathname: '/products' } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-current', 'page');
  },
};

export const ClickNavigates: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(getRouter().push).toHaveBeenCalledWith('/products');
  },
};
```

| parameter             | 値                                                                                                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nextjs.appDirectory` | `true` で App Router（`next/navigation`）。既定は `false`                                                                                                                                     |
| `nextjs.navigation`   | App Router のルート `{ pathname, query, segments }`（既定 `{ pathname: '/', query: {}, segments: [] }`）。`usePathname`、`useSearchParams`、`useParams`、`useSelectedLayoutSegment(s)` が読む |
| `nextjs.router`       | Storybook の既定の Pages Router（`pathname`、`asPath`、`query`、`basePath` など。`locale` は globals の `locale` から）にマージされる。ここに書いた関数は、ルーターのメソッドの実装になる     |

`<Link>` をクリックしてもストーリーからは移動せず、Storybook と同じくスパイ `next/link::Link` を呼びます。`appDirectory` では、
描画中に `redirect()` が投げられると、Next.js のリダイレクト境界と同じく、代わりにルーターの `push` か `replace` を呼びます。

## リクエストのデータ {#request-data}

`headers()`、`cookies()`、`draftMode()` は、どのストーリーでも空の状態から始まります。`beforeEach` で書き込みます。

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { cookies } from '@soroe/soroe/nextjs/headers.mock';
import { expect } from '@soroe/soroe/test';

import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {
  beforeEach() {
    cookies().set('name', 'Sol');
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Sol/u)).toBeInTheDocument();
    await expect(cookies().get).toHaveBeenCalledWith('name');
  },
};
```

```tsx file=src/components/Greeting.tsx
import { cookies } from 'next/headers';

export async function Greeting() {
  const jar = await cookies();
  return <p>Welcome, {jar.get('name')?.value ?? 'guest'}</p>;
}
```

ほかに対応しているのは、CSS Modules、Sass（`sass` を入れた場合）、プロジェクトの PostCSS 設定、Styled JSX（`<style jsx>` と
`styled-jsx/css`。プロジェクトの `next` がコンパイル）、`tsconfig.json` の `paths` に書いたエイリアス（`@/…`）、`.env` の
`NEXT_PUBLIC_*` 変数、[`next/font`](#fonts) です。

## フォント {#fonts}

_Google Fonts をビルド時に取得するのは 0.0.2 より後（[新着情報](../../whats-new.md)）。_

`next/font/local` と `next/font/google` は Next.js と同じく `className`、`style`、`variable` を返します。

```tsx nocheck
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const Title = () => <h1 className={inter.className}>Hello</h1>;
```

Storybook と同じく、Google Fonts のスタイルシートはカタログのビルド中に取得し、カタログに含めます。フォントのファイルは
`fonts.gstatic.com` に置かれたままで、ストーリーに必要なものをブラウザーがダウンロードします。オプションは、Next.js が求める
とおりリテラルで書いてください。それ以外の書き方の呼び出しでは、代わりに Google Fonts へのリンクを足します。

- 取得したスタイルシートは[コンパイルキャッシュ](../../writing-tests/in-ci.md#vue-svelte-and-mdx-the-compile-cache)に残るので、
  Google からの応答を待つのは最初のビルドだけです。
- Google Fonts に接続できないとき、`soroe build` は数回試してから失敗し、開発サーバーは警告を出して続行します。
- `SOROE_GOOGLE_FONTS=off` にすると何も取得せず、代替フォントを使います。
- Next.js のテスト用の変数 `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` には、スタイルシートの URL と CSS を対応付けるモジュールを
  指定します。

## 画像 {#images}

`next/image` は普通の `<img>` を描画します。Next.js と同じく、静的な画像のインポートは大きさを持つオブジェクトなので、
`<Image src={logo} />` に `width` と `height` は要りません。

```tsx nocheck
import Image from 'next/image';

import logo from './logo.png';

export function Logo() {
  return <Image src={logo} alt="Acme" />; // logo is { src, width, height, blurDataURL }
}
```

Storybook と同じく、`parameters.nextjs.image` で、ストーリーのすべての `<Image>` に既定の props を渡せます
（`{ loading: 'eager' }` など）。

`<Image src="/logo.svg" />` のようにルートから書いたパスは、`public/` のファイルを指します。GitHub Pages のように
カタログをフォルダの下で配信するとき、`<Image>` はそのファイルをカタログのフォルダから読みます。`loader` と
`overrideSrc` が返すアドレスは、そのまま使います。

## サーバーコンポーネント {#server-components}

非同期のサーバーコンポーネントは、ストーリーの `component` としても、ほかのコンポーネントの中でも、ブラウザーで描画されます。
カタログは、読み込みが終わるまで待ってからストーリーの描画完了を知らせるので、テストとスナップショットには描画後の出力が
入ります。Storybook では `features.experimentalRSC` が必要ですが、ここでは常に有効です。データは上の `.mock` モジュール、
[モジュールのモック](../../writing-stories/mocking-data-and-modules/mocking-modules.md)、
[MSW](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md) のどれかでモックします。

## コンポーネントが import する MDX {#mdx-in-components}

コンポーネントが import する `.mdx` ファイル（`@next/mdx` を使うプロジェクト）は、React コンポーネントになります。コンパイルには、`@mdx-js/loader` と一緒に入るプロジェクトの
`@mdx-js/mdx` を使います。要素は Next.js と同じく `mdx-components` ファイルから取ります。`createMDX()` に渡した remark と rehype のプラグインは適用されません。
開発サーバーでは、このファイルを保存するとストーリーを読み込み直します。

## 制限 {#limitations}

- Server Actions はモックされません。代わりに、`action` の arg に関数を渡してください。
- `next.config` の `webpack`、`turbopack`、`compiler` に効果はありません。`bunfig.toml` の Bun プラグインを使ってください。

TypeScript では、`next` を入れてその型を使うか、`tsconfig.json` の `paths` で `next/*` をモックに向けてください。

<!-- translated from: b6a7ff7b1aee -->
