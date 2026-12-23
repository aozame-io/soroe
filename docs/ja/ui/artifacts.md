# Claude のアーティファクトとビルドしないページ

Soroe UI は 1 枚の HTML ファイルでも動きます。バンドラーも、インストールも要りません。ページは部品と Preact を CDN から
読み込みます。Claude がアーティファクトとして書くのは、こういうページです。レポートやダッシュボード、小さなツールを、
アプリのほかの画面と同じ見た目にできます。

自分のアプリで使うなら、[パッケージをインストール](./install.md)してください。バンドラーが使っている部品だけを取り込みます。

## ページ {#the-page}

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Orders</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/styles.css" />
    <script type="importmap">
      {
        "imports": {
          "preact": "https://cdn.jsdelivr.net/npm/preact@11.3.0/dist/preact.mjs",
          "preact/hooks": "https://cdn.jsdelivr.net/npm/preact@11.3.0/hooks/dist/hooks.mjs",
          "preact/jsx-runtime": "https://cdn.jsdelivr.net/npm/preact@11.3.0/jsx-runtime/dist/jsxRuntime.mjs",
          "@soroe/ui": "https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/preact.server.js",
          "@soroe/icons": "https://cdn.jsdelivr.net/npm/@soroe/icons@0.0.5/preact.js"
        }
      }
    </script>
    <style>
      body {
        margin: 0;
        font: var(--soroe-text-m) / 1.45 var(--soroe-font);
        color: var(--soroe-text);
        background: var(--soroe-bg);
      }
      main {
        max-width: 720px;
        margin: 0 auto;
        padding: var(--soroe-space-xl);
      }
    </style>
  </head>
  <body>
    <main id="app"></main>
    <script type="module">
      import { h, render } from 'preact';
      import { useState } from 'preact/hooks';
      import { Button, Heading, Notice, Stack, UiProvider } from '@soroe/ui';
      import { CheckIcon } from '@soroe/icons';

      function App() {
        const [saved, setSaved] = useState(false);
        return h(
          Stack,
          null,
          h(Heading, { level: 1 }, 'Orders'),
          h(
            Stack,
            { row: true },
            h(Button, { tone: 'primary', onClick: () => setSaved(true) }, h(CheckIcon), ' Save'),
          ),
          saved ? h(Notice, { tone: 'success' }, 'Everything is saved.') : null,
        );
      }

      render(
        h(UiProvider, { locale: 'en-US', theme: 'system' }, h(App)),
        document.querySelector('#app'),
      );
    </script>
  </body>
</html>
```

バンドラーを使うアプリとは、次の点が違います。

- **スタイルシートは自分でリンクします。** `styles.css` には、すべての部品のスタイルと `--soroe-` の変数が入っています。リンクしないと
  部品は素の HTML の見た目になります
- **バージョンは最後まで書きます。** `@soroe/ui` や `@latest` ではなく、`@soroe/ui@0.0.5` と書きます。1.0 まではバージョンによって props が変わることがあり、
  ビルドし直さないページは動き続けなければならないからです。いちばん新しいバージョンは [npm](https://www.npmjs.com/package/@soroe/ui) で確かめられます。
  `@soroe/ui` と `@soroe/icons` のバージョンは同じです
- **JSX の代わりに `h()` を使います。** JSX にはビルドが要ります。`<Button tone="primary">Save</Button>` は、ビルドすると
  `h(Button, { tone: 'primary' }, 'Save')` になります。子として関数を受け取る部品にも同じ書き方で関数を渡します。
  `h(FormField, { label: 'Name' }, (control) => h(TextField, { ...control, name: 'name' }))`
- **すべての部品が一度に届きます。** 通信の量はスクリプトが約 55 KB、スタイルが約 13 KB で、Preact がさらに 5 KB です。
  ページが自分でアイコンを描かないなら、インポートマップから `@soroe/icons` を外してください

### 書体 {#the-typeface}

_0.0.5 より後に追加（[新着情報](../whats-new.md)）_

何も足さなければ、文字は端末の書体で出ます。Soroe UI の書体はパッケージに入っているもう 1 つのスタイルシートで読み込めます。
フォントのファイルも同じ CDN から届きます。日本語の文字には Google Fonts の Noto Sans JP を足してください。`--soroe-font` には
この名前が初めから入っています。

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@soroe/ui@VERSION/fonts.css" />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..700&display=swap"
/>
```

`VERSION` にはページで使うバージョンを書きます。0.0.5 にはまだ `fonts.css` がありません。

ほかはこのガイドのほかのページと同じです。部品も、props も、[テーマ](./theming.md)も、[言語](./languages.md)も変わりません。
入力を受け取るには Preact のいつものとおり `onInput` を使います。

## Claude のアーティファクト {#claude-artifacts}

Claude は上のようなページをアーティファクトとして公開できます。アーティファクトは `cdn.jsdelivr.net` からスクリプトとスタイルシートとフォントを、
Google Fonts からフォントを読み込めるので、ページはそのまま使えます。アーティファクトならではの点が 3 つあります。

- **見ている人のテーマ。** ビューアーは `<html>` に `data-theme="light"` か `data-theme="dark"` を書きます。端末の設定に任せるときは
  何も書きません。これをプロバイダーに渡します。`theme: document.documentElement.dataset.theme ?? 'system'`
- **フォームの送り先がありません。** `onSubmit` をページの中で受け、`event.preventDefault()` を呼びます
- **ほかのホストへは通信できません。** ページに出すデータはページの中に書きます

### Claude Docs の文書の中で {#in-a-claude-doc}

Claude Docs の文書の見た目は決まっていて、本文とグラフに Soroe UI の部品や色は使えません。文章は文書に書き、動く部分（並べ替える表、フォーム、
ダッシュボード）は Soroe UI でアーティファクトにして、文書の中に出します。アーティファクトのリンクだけを 1 つの段落に置き、`live=1` を付けます。

```md
[Orders this week](https://claude.ai/artifact/…?live=1)
```

アーティファクトは文書の中のリンクの下で動きます。Safari、iPhone、iPad と書き出したファイルでは、リンクだけが出ます。文書を読む人には、
アーティファクトを開く権限も必要です。

### Claude に使わせる {#tell-claude-to-use-it}

Claude は何も言われなければ Soroe UI を知りません。次の文を依頼か、プロジェクトの指示か、スキルに入れてください。

```md
Build this page with Soroe UI (@soroe/ui), in one HTML file without a build step.

- Start from the page in https://github.com/aozame-io/soroe/blob/main/docs/ui/artifacts.md: the same
  stylesheet links (styles and typeface) and import map, with exact versions, and Preact's `h()`
  instead of JSX.
- The components and their props, with a comment on each, are in
  https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/preact.d.ts. Read it before using a component, and use
  no prop that is not in it.
- Use the components for everything they cover (layout with Stack, Grid and Card; Heading; Button;
  FormField with TextField, Select, Switch; DataTable; Tabs; Dialog; Notice; Stat; Badge) and write
  no CSS for them. For what is left, use the `--soroe-` variables: no colors or sizes of your own.
- One UiProvider around everything. Its theme is
  `document.documentElement.dataset.theme ?? 'system'`.
```

## この使い方でできないこと {#what-does-not-work-this-way}

- **React。** 上のページは Preact 用です。Preact は小さく、ブラウザーがそのまま読めるファイルで配られています。React はバンドラーと一緒に使ってください
- **オフライン。** ページは開くたびに CDN を必要とします
- **型。** 書いた props は何にも検査されません。間違った prop はエラーにならずに無視されます

<!-- translated from: 8a256e067a4c -->
