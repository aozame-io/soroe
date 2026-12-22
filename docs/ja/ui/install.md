# Soroe UI のインストール

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

Soroe UI はプレリリースなので、`alpha` を付けて入れます。

```sh
bun add @soroe/ui@alpha
```

npm、pnpm、Yarn でも入ります。例: `npm install @soroe/ui@alpha`

入口はフレームワークごとに分かれています。使うものからだけ読み込んでください。

- `@soroe/ui/react`: React 19 以上
- `@soroe/ui/preact`: Preact 11 以上
- `@soroe/ui/hono`: Hono 5 以上
- `@soroe/ui/styles.css`: スタイル。どのフレームワークでも同じです

## スタイルを読み込む {#add-the-styles}

スタイルシートを 1 回だけ読み込みます。ページの文字と背景は部品が決めないので、同じ所に書いておきます。

```css file=src/app.css
@import url('@soroe/ui/styles.css');

body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

コードから CSS を読み込めるバンドラー（Bun、Vite、Next.js）なら、`import '@soroe/ui/styles.css'` でもかまいません。

中身はすべてカスケードレイヤー `soroe` に入っています。レイヤーの外の CSS は、セレクターが何であってもこれに勝ちます。変えるために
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

React の入口には `'use client'` が付いているので、サーバーコンポーネントから部品をそのまま描けます。ただし、関数はサーバー
コンポーネントからクライアントコンポーネントに渡せません。`onClick` も、`FormField` と `Tooltip` が子として受け取る関数も同じです。こうした
ものは、`'use client'` で始まる自分のファイルに置いてください。

スタイルシートは、ルートレイアウトの `app/layout.tsx` で読み込みます。

## Preact {#preact}

部品も props も同じで、入口だけが違います。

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

サーバーでは、Hono が部品を HTML にします。クラス名は決まっているので、ページに要るのはスタイルシートだけです。

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { Button, Dialog, DialogActions, Heading } from '@soroe/ui/hono';
import { Hono } from 'hono';

const app = new Hono();

app.get('/styles.css', () => {
  return new Response(Bun.file(Bun.fileURLToPath(import.meta.resolve('@soroe/ui/styles.css'))));
});

app.get('/', (c) =>
  c.html(
    <html lang="en">
      <head>
        <title>Report</title>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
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
      </body>
    </html>,
  ),
);

export default app;
```

このページにはクライアントの JavaScript がありませんが、ダイアログは開いて閉じます。ブラウザーの機能だからです。`Disclosure`、
`Accordion`、リンク、ふつうの入力欄も同じです。`ComboBox` や `Calendar` のように状態を持つ部品は、ブラウザーで `hono/jsx/dom` が要ります。

ほかのフレームワークと違うことが 2 つあります。

- hono/jsx の `hydrateRoot` は、サーバーが送ったものを描き直します。それより前に開いたダイアログや、打った文字は消えます。動きの
  ある所は小さく分けて、それぞれを 1 つのルートにしてください
- サーバーは、`Select` の `value` を HTML に書きません。代わりに `<option>` に `selected` を付けてください

## ブラウザー {#browsers}

ダイアログを開くボタンは、ブラウザーの `command` と `commandfor` という属性を使います。主なブラウザーは、次のバージョンから
対応しています。

- Chrome と Edge 135（2025 年 4 月）
- Firefox 144（2025 年 10 月）
- Safari 26.2（2025 年 12 月）

もっと古いブラウザーでは、invoker commands のポリフィルをアプリより先に読み込むか、`showModal()` で自分で開いてください。

自動の試験は Chrome だけで回しています。

## 動いているか確かめる {#check-that-it-works}

`Button` を 1 つ描いてみてください。ブラウザーの素のボタンに見えるなら、スタイルシートが読み込まれていません。ダークテーマで
ページが白いままなら、`body` の指定がありません。

<!-- translated from: 8cae9fab5ace -->
