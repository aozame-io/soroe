# ポータブルストーリー

ストーリーをカタログの外、主に単体テストで使うための `@soroe/soroe` の関数です。完全な例は
[単体テストでストーリーを使う](../writing-tests/integrations/stories-in-unit-tests.md)にあります。

## `composeStories(module, options?)` {#composestoriesmodule-options}

ストーリーのモジュール（`import * as stories from './Button.stories'`）を受け取り、エクスポートごとに合成済みの
ストーリーを 1 つずつ持つオブジェクトを返します。

## `composeStory(story, meta, options?)` {#composestorystory-meta-options}

1 つのストーリーを meta と合成します。

どちらの関数でも、次のオプションを使えます。

| オプション      | 意味                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `renderer`      | `run()` で使うレンダラーのモジュール（`import * as renderer from '@soroe/soroe/react'`）         |
| `defaultRender` | `render` の無いストーリーで使う render。`renderer` に含まれる                                    |
| `preview`       | この呼び出しで、`setProjectAnnotations` で設定したものの代わりに使うプロジェクトのアノテーション |
| `exportName`    | （`composeStory`）id と名前に使うエクスポート名                                                  |

合成済みのストーリーは関数 `(extraArgs?) => renderResult` で、`id`、`storyName`、`args`、`argTypes`、`parameters`、`globals`、
`tags`、`run`、`load`、`play` のプロパティを持ちます。

## ストーリーを実行する {#running-a-story}

_0.1.0-alpha.1 より後に追加（[新着情報](../whats-new.md)）。_

`await story.run(context?)` は、カタログと同じ流れでストーリー全体を実行します。ローダー、`beforeEach`、描画、play 関数、
`afterEach` と、`parameters.a11y.test` が `'error'` ならアクセシビリティの検査です。play 関数には、カタログと同じもの
（`canvas`、`userEvent`、`mount`、`step` など）がすべて渡ります。どれかが失敗すると、`run()` が返す Promise は reject されます。

- DOM（ブラウザー、happy-dom、jsdom）と `renderer` が必要です。
- ストーリーは `<body>` の中の新しい要素か、渡した `canvasElement` に描画します。描画した結果は次の `run()` か `load()` まで残るので、
  続けて検証を書けます。
- `context` に渡した値は、ストーリーのコンテキストの一部を置き換えます。Storybook と同じく、`args` はストーリーの args 全体を置き換えます。
  1 つだけ変えるには `{ args: { ...Primary.args, label: 'Other' } }` を渡してください。

自分のテストツールで描画するときは、次の 2 つを使います。

- `await story.load()` は、ローダーと `beforeEach` を実行します。その後に描画するコンポーネントは、読み込んだデータを受け取ります。
- `await story.play({ canvasElement })` は、描画先の要素（既定は `<body>`）に対して play 関数を実行します。play 関数の無い
  ストーリーでは、`play` は `undefined` です。

## `setProjectAnnotations(preview, options?)` {#setprojectannotationspreview-options}

プレビューファイルのアノテーションを、以降のすべての `composeStories` に適用します。アドオンのプレビューモジュールも
含めるには、`setProjectAnnotations([addonPreview, preview])` のように配列で渡します。`definePreview()` の結果はそのまま渡せます。
`options.renderer` は、以降に合成・実行するすべてのストーリーのレンダラーになります。戻り値は合成済みのアノテーションで、
`beforeAll` を呼ぶときなどに使えます。

<!-- translated from: 344bbd798e73 -->
