# ポータブルストーリー

ストーリーをカタログの外、主に単体テストで使うための、`@soroe/soroe` の関数です。完全な例は
[単体テストでストーリーを使う](../writing-tests/integrations/stories-in-unit-tests.md)にあります。

## `composeStories(module, options?)` {#composestories-module-options}

ストーリーのモジュール（`import * as stories from './Button.stories'`）を受け取り、エクスポートごとに合成済みの
ストーリーを 1 つずつ持つオブジェクトを返します。

## `composeStory(story, meta, options?)` {#composestory-story-meta-options}

1 つのストーリーを meta と合成します。

どちらでも使えるオプション:

| オプション      | 意味                                                                          |
| --------------- | ----------------------------------------------------------------------------- |
| `defaultRender` | `render` の無いストーリーで使う render。`soroe/<renderer>` からインポートする |
| `preview`       | この呼び出しで、グローバルなものの代わりに使うプロジェクトのアノテーション    |
| `exportName`    | （`composeStory`）id と名前に使うエクスポート名                               |

合成済みのストーリーは関数 `(extraArgs?) => renderResult` で、`id`、`storyName`、`args`、`argTypes`、`parameters`、`tags`、
`play({ canvasElement, args? })` のプロパティを持ちます。

## `setProjectAnnotations(preview)` {#setprojectannotations-preview}

プレビューファイルのアノテーションを、以降のすべての `composeStories` に適用します。アドオンのプレビューモジュールも
含めるには、配列で渡します: `setProjectAnnotations([addonPreview, preview])`。`definePreview()` の結果はそのまま渡せます。

**未対応**: ポータブルストーリーでの `story.run()`、`story.load()`、完全な play のコンテキスト（`canvas`、
`userEvent`、`mount`）。

<!-- translated from: dd8793a63dd2 -->
