# CSF

デフォルトエクスポート（meta）と、ストーリーのオブジェクトに書けるフィールドの一覧です。型は `@soroe/soroe` の `Meta`・`StoryObj`・`Story` です。

## Meta {#meta}

| フィールド                                                                                                        | 意味                                                               |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `title`                                                                                                           | サイドバーのパス。既定はファイルのパスから                         |
| `component`                                                                                                       | ストーリーが描画し、ドキュメントにするコンポーネント               |
| `subcomponents`                                                                                                   | 関連するコンポーネント。ドキュメントページの args の表にタブで出る |
| `id`                                                                                                              | ストーリーの id でタイトルの代わりに使う。URL を変えないためのもの |
| `includeStories`、`excludeStories`                                                                                | エクスポート名（配列）か正規表現                                   |
| `args`、`argTypes`、`parameters`、`decorators`、`loaders`、`beforeEach`、`afterEach`、`render`、`tags`、`globals` | ファイルのすべてのストーリーで共有                                 |
| `play`                                                                                                            | play 関数を持たないストーリーで使う play 関数                      |

## ストーリー {#story}

| フィールド                                         | 意味                                          |
| -------------------------------------------------- | --------------------------------------------- |
| `name`                                             | 表示名。既定はエクスポート名から              |
| `args`、`argTypes`、`parameters`                   | meta とプレビューのものに上書きでマージされる |
| `decorators`、`loaders`、`beforeEach`、`afterEach` | meta とプレビューのものに追加される           |
| `render`                                           | `(args, context) => …`                        |
| `play`                                             | `(context) => Promise<void>`                  |
| `tags`                                             | 継承したタグに追加される。`!tag` で外す       |
| `globals`                                          | このストーリーで固定する globals              |

CSF 2 の関数ストーリー（`export const A = (args) => …` と `A.args = …`）にも対応しています。
ファクトリー形式は [CSF Factories](../writing-stories/csf-factories.md) を見てください。

## 静的な解析 {#static-analysis}

ストーリーファイルは実行せずにインデックスされます。サイドバーに反映させるには、`title`、`id`、`tags`、`name`、
`includeStories`、`excludeStories` をリテラルで書く必要があります。ほかのフィールドは計算した値でも構いません。

<!-- translated from: 387e510817b8 -->
