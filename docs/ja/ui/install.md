# Soroe UI のインストール

Soroe UI はプレリリースなので、`alpha` を付けて入れます。

```sh
bun add @soroe/ui@alpha
```

npm、pnpm、Yarn でも入ります（例: `npm install @soroe/ui@alpha`）。

読み込み元はフレームワークごとに分かれています。使うフレームワークのものだけを読み込んでください。

- `@soroe/ui/react`: React 19 以上
- `@soroe/ui/preact`: Preact 11 以上
- `@soroe/ui/hono`: Hono 5 以上

## アプリに組み込む {#set-up-your-app}

`UiProvider` を `<body>` の中に 1 つ置いて、アプリ全体を包みます。

```tsx file=src/main.tsx
import { UiProvider } from '@soroe/ui/react';
import { createRoot } from 'react-dom/client';

import './app.css';
import Hello from './Hello';

createRoot(document.querySelector('#root')!).render(
  <UiProvider locale="en-US">
    <Hello />
  </UiProvider>,
);
```

アプリの[言語と国](./languages.md)と[テーマ](./theming.md#light-and-dark)も、ここに渡します。渡さなければ、部品の言葉は英語で、
テーマはライトになります。

スタイルは部品と一緒に入り、バンドラーが足すのは使っている部品の分だけです。Hono がサーバーでページを描くときは、
`UiProvider` がスタイルをページに書きます。

<!-- props: UiProvider -->

ページそのものには [`AppLayout`](./components/layout.md#the-page-around-an-app) があります。上のバーと横のメニューが付いていて、文字と背景も決めてくれます。使わないときは、
自分の CSS に書いてください。

```css file=src/app.css
body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

部品のスタイルはカスケードレイヤー `soroe` に入っています。レイヤーの外の CSS は、セレクターが何であってもこれより優先されます。変えるために
`!important` を付ける必要はありません。

## React {#react}

```tsx file=src/Hello.tsx live
import { Button, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Hello() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack>
      <Stack row>
        <Button tone="primary" onClick={() => setSaved(true)}>
          Save
        </Button>
      </Stack>
      {saved ? <Notice tone="success">Everything is saved.</Notice> : null}
    </Stack>
  );
}
```

### Next.js とサーバーコンポーネント {#nextjs-and-server-components}

React の部品には `'use client'` が付いているので、サーバーコンポーネントから部品をそのまま描けます。ただし、関数はサーバー
コンポーネントからクライアントコンポーネントに渡せません。`onClick` も、`FormField` と `Tooltip` が子として受け取る関数も同じです。こうした関数を渡す
部品は、`'use client'` で始まる自分のファイルに置いてください。

そこで、`UiProvider` も自分のファイル `app/providers.tsx` に置きます。`navigate` を渡すと、部品の中のリンクが、読み込み直さずにページを
移動します。

```tsx nocheck
'use client';

import { Toasts, UiProvider } from '@soroe/ui/react';
import { useRouter } from 'next/navigation';

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <UiProvider navigate={router.push}>
      <Toasts>{children}</Toasts>
    </UiProvider>
  );
}
```

これを、ルートレイアウトの `app/layout.tsx` に置きます。

```tsx nocheck
import './app.css';
import { Providers } from './providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

## Preact {#preact}

部品も props も同じで、読み込み元だけが違います。

```tsx nocheck
import { Button, Notice, Stack } from '@soroe/ui/preact';
import { useState } from 'preact/hooks';

export function Hello() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack>
      <Button tone="primary" onClick={() => setSaved(true)}>
        Save
      </Button>
      {saved ? <Notice tone="success">Everything is saved.</Notice> : null}
    </Stack>
  );
}
```

`preact/compat` は要りません。文字の入力は `onInput` で受け取ります。Preact の `onChange` は、欄から離れるまで呼ばれません。

## hono/jsx {#honojsx}

サーバーでは、Hono が部品を HTML にし、`UiProvider` がスタイルを足します。

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { Button, Dialog, DialogActions, Heading, UiProvider } from '@soroe/ui/hono';
import { Hono } from 'hono';

const app = new Hono();

app.get('/', (c) =>
  c.html(
    <html lang="en">
      <head>
        <title>Report</title>
      </head>
      <body>
        <UiProvider>
          <Heading level={1}>Report</Heading>
          <Button opens="delete">Delete…</Button>
          <Dialog id="delete" title="Delete the report?">
            <form method="post" action="/delete">
              <DialogActions>
                <Button closes="delete">Cancel</Button>
                <Button type="submit" tone="danger">
                  Delete
                </Button>
              </DialogActions>
            </form>
          </Dialog>
        </UiProvider>
      </body>
    </html>,
  ),
);

export default app;
```

Content-Security-Policy を厳しくしているなら、`style-src` の nonce を渡します（例: `<UiProvider nonce={nonce}>`）。

このページにはクライアントの JavaScript がありませんが、ダイアログは開閉できます。ブラウザーの機能だからです。`Disclosure`、
`Accordion`、リンク、ふつうの入力欄も同じです。`ComboBox`、`Calendar`、`DatePicker` のように状態を持つ部品は、ブラウザーで `hono/jsx/dom` が要ります。

ほかのフレームワークと違うことが 2 つあります。

- hono/jsx の `hydrateRoot` は、サーバーが送ったものを描き直します。それより前に開いたダイアログや、打った文字は消えます。動きの
  ある所は小さく分けて、それぞれを 1 つのルートにしてください
- サーバーは `Select` の `value` を HTML に書きません。代わりに `<option>` に `selected` を付けてください
- hono/jsx では、サーバーでもブラウザーでも `defaultValue` と `defaultChecked` が効きません。入力欄は空のまま、チェックは外れたままで始まります。`value` と `checked` を使ってください

## バンドラーを通らないページ {#pages-without-a-bundler}

React や Preact をサーバーだけで描き、ブラウザー向けのバンドラーを使わないページには、スタイルを読み込む仕組みがありません。そうしたページでは、全部を 1 つに
まとめた `@soroe/ui/styles.css` をリンクします。ほかのページではリンクしないでください。スタイルが二重に読み込まれます。

## ブラウザー {#browsers}

ダイアログを開くボタンは、ブラウザーの `command` と `commandfor` という属性を使います。主なブラウザーは、次のバージョンから
対応しています。

- Chrome と Edge 135（2025 年 4 月）
- Firefox 144（2025 年 10 月）
- Safari 26.2（2025 年 12 月）

これより古いブラウザーでは、invoker commands のポリフィルをアプリより先に読み込むか、`showModal()` で自分で開いてください。

自動テストは Chrome だけで実行しています。

## 動いているか確かめる {#check-that-it-works}

`Button` を 1 つ描いてみてください。ブラウザーの素のボタンに見えるなら、スタイルが入っていません。Hono なら `UiProvider` があるか、
ほかのフレームワークなら、パッケージが読み込む CSS をバンドラーが扱えるかを見てください。ダークテーマでページが白いままなら、`body` の指定がありません。

<!-- translated from: 84fb0daf2728 -->
