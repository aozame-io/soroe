# ストーリーを埋め込む

`iframe.html` を開くと、カタログの UI 無しで、ストーリーを 1 つずつ表示できます。

```html
<iframe
  src="https://ui.example.com/iframe.html?id=components-button--primary&viewMode=story"
  width="100%"
  height="200"
  title="Button, primary"
></iframe>
```

カタログの URL と同じ形式で `args=` と `globals=` を足すと、状態を選べます
（`&args=label:Buy+now&globals=backgrounds.value:dark` など）。

`embed=true` を足すと、Storybook と同じく、play 関数を動かさずにストーリーを表示します。

## UI を減らしてカタログを埋め込む {#embedding-the-catalog-with-a-reduced-ui}

UI の一部を隠したカタログ全体を埋め込むには、`index.html` を次のクエリパラメーター（Storybook と同じ）付きで開きます。
パラメーターはその URL で開いたときだけ適用され、保存はされません。

| パラメーター      | 効果                                                                |
| ----------------- | ------------------------------------------------------------------- |
| `full=1`          | キャンバスだけを表示する                                            |
| `nav=0`           | サイドバーを隠す                                                    |
| `panel=0`         | アドオンパネルを隠す。`panel=right` / `panel=bottom` は位置を決める |
| `addonPanel=<id>` | パネルを選ぶ。例: `addonPanel=controls`                             |
| `shortcuts=0`     | キーボードショートカットを無効にする                                |

ほかに足したクエリパラメーター（`?theme=dark` など）は `iframe.html` に渡され、プレビューのコードから読めます。

開発サーバーを埋め込めるのは、同じマシンのページだけです（[セキュリティ](../api/main-config.md#security)）。ビルドした
カタログはどこにでも埋め込めます。埋め込むのがストーリーだけなら、`soroe build --preview-only` でカタログの UI を省けます。

## ドキュメントページ {#docs-pages}

ドキュメントページも同じ `iframe.html` で、`viewMode=docs` を付けて開くと描画されます
（`iframe.html?id=components-button--docs&viewMode=docs`）。

<!-- translated from: 8f40fca16ec3 -->
