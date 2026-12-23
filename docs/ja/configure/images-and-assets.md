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

```svg file=brand/logo.svg
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" /></svg>
```

2 つのフォルダに同じファイルがあるときは、先に書いたフォルダのものが使われます。`staticDirs` に書いたフォルダが存在しなければ、エラーを出して
ビルドを止めます。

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
  managerHead: (head) => `${head}<link rel="icon" href="/favicon.svg" />`,
});
```

<!-- translated from: 1829c6950d46 -->
