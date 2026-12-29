# 画像・フォント・アセット

## ファイルをインポートする {#importing-files}

JavaScript からインポートした画像などのファイルは Bun がバンドルし、その URL を返します。

```tsx file=src/components/Logo.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import logo from '../logo.svg';

function Logo() {
  return <img src={logo} alt="Acme" width={120} />;
}

const meta = { component: Logo } satisfies Meta<typeof Logo>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

```svg file=src/logo.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32"><rect width="120" height="32" rx="6" fill="#3d4fd6"/></svg>
```

```ts file=src/assets.d.ts
declare module '*.svg' {
  const url: string;
  export default url;
}
```

## フォルダを配信する {#serving-a-folder}

CSS から参照するフォントや HTML 文字列で使う画像のように、パスを変えたくないファイルは静的フォルダに置きます。`public/`
フォルダは自動で使われます。ほかのフォルダは、Storybook と同じオプション `staticDirs` に並べます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  staticDirs: ['static', { from: './brand', to: '/brand' }],
});
```

パスだけを書いた項目の中身は、開発サーバーではルートから配信し、ビルドでは出力フォルダにコピーします。`static/fonts/inter.woff2` は
`/fonts/inter.woff2` に、次のスタイルシートは `/fonts.css` になります。

```css file=static/fonts.css
@font-face {
  font-family: Inter;
  src: url('/fonts/inter.woff2') format('woff2');
}
```

`{ from, to }` の項目は `to` の下に置かれるので、`brand/logo.svg` は `/brand/logo.svg` になります。

```svg file=brand/logo.svg project=main,favicon
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" /></svg>
```

2 つのフォルダに同じファイルがあるときは、先に書いたフォルダのものが使われます。`staticDirs` に書いたフォルダが存在しなければ、エラーを出して
ビルドを止めます。

## ブラウザーのタブのアイコン {#the-browser-tabs-icon}

`public/` のようにルートで配信するフォルダに `favicon.svg` か `favicon.ico` があると、Storybook と同じく、カタログを開いた
ブラウザーのタブのアイコンになります。ほかの画像を使うときは `favicon` に指定します。指定できるのは、`staticDirs` にある
ファイルのアドレスか、`data:` または `https:` のアドレスです。

```ts file=soroe.config.ts project=favicon
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  staticDirs: [{ from: './brand', to: '/brand' }],
  favicon: './brand/logo.svg',
});
```

`managerHead` にアイコンがあれば、この 2 つの代わりにそれを使います。どれもなければ、タブには Soroe のアイコンが出ます。
ただし、[テーマ](./theming.md)の `brandImage` の縦と横の長さがほぼ同じなら、その画像が出ます。

アイコンは `.soroe/manager.ts` のスクリプトからではなく、ここに挙げた方法で指定してください。そうすると、アイコンは最初から
ページに含まれます。Safari がアイコンを探すのは、ページを読み込むときの 1 回だけです。

## キャンバスの `<head>` にタグを足す {#adding-tags-to-the-canvas-head}

`previewHead` は、開発サーバーでもビルドでも、キャンバスのページの `<head>` の最後に、書いたとおりに挿入されます。
フォントのスタイルシート、meta タグ、コンポーネントより先に読み込む必要のあるスクリプトに使います。

```ts file=soroe.config.ts project=head
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  previewHead: '<link rel="stylesheet" href="/fonts.css" />',
});
```

Storybook と同じく、`previewHead`、`previewBody`（キャンバスのページの `<body>` の先頭）、`managerHead`（カタログの UI の
`<head>`）には、そこまでに組み立てた HTML を受け取る関数も渡せます。

```ts file=soroe.config.ts project=body
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  previewBody: (body) => `${body}<div id="portal-root"></div>`,
  managerHead: (head) => `${head}<link rel="stylesheet" href="/fonts.css" />`,
});
```

<!-- translated from: 09971cd77daa -->
