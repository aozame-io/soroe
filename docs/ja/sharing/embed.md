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

## iframe をストーリーの大きさに合わせる {#fit-the-iframe-to-the-story}

_0.1.0-alpha.9 より後に追加。_

`embed=true` を付けて開いたストーリーは、埋め込んだページに自分の大きさを伝えます。伝えるのは、描画のたびと、
後から大きさが変わったときです。埋め込むページのオリジンは問いません。

```html
<iframe id="buy" title="Button, primary"></iframe>
<script>
  const catalog = 'https://ui.example.com';
  const frame = document.querySelector('#buy');
  addEventListener('message', (event) => {
    if (event.origin !== catalog || event.source !== frame.contentWindow) return;
    if (event.data?.type !== 'soroe/story-size') return;
    frame.style.height = `${event.data.height}px`;
  });
  frame.src = `${catalog}/iframe.html?id=components-button--primary&viewMode=story&embed=true`;
</script>
```

メッセージの形は `{ type: 'soroe/story-size', id, width, height }` です。`id` はストーリーの id です。`width` と `height` は、
ストーリーと周りの余白が収まるいちばん小さいウィンドウの大きさで、単位は CSS ピクセルです。
`src` は、リスナーを登録した後に設定します。先に設定すると、最初のメッセージを受け取れないことがあります。

- `div` やフォームのように行の幅いっぱいに広がる要素は、iframe と同じ幅になります。`width` が役に立つのは、
  ボタンのように自分の幅を持つストーリーだけです
- ウィンドウと同じ高さ（`100vh`）のストーリーには、決まった高さがありません。iframe の高さを固定してください
- ドキュメントページは大きさを伝えません

ストーリーを埋め込んだページなら、どのページでもこの値を受け取れます。ストーリーのほかの内容は伝わりません。

## sandbox 付きの iframe に埋め込む {#in-a-sandboxed-iframe}

_0.1.0 より後に追加。_

`sandbox` に `allow-same-origin` が無い iframe でも、ストーリーを表示できます。この iframe の中では、ブラウザーは保存領域、Cookie、
Service Worker をページに使わせません。

```html
<iframe
  sandbox="allow-scripts allow-forms"
  src="https://ui.example.com/iframe.html?id=components-button--primary&viewMode=story&embed=true"
  title="Button, primary"
></iframe>
```

- カタログを配信するサーバーは `Access-Control-Allow-Origin: *` を返す必要があります。返さないと、ブラウザーがスクリプトの読み込みを
  拒否します。GitHub Pages は返します。`soroe dev` と `soroe preview` は返しません
- ストーリーが `localStorage` と `sessionStorage` に保存した値は、iframe を読み込み直すと消えます。保存したときに、コンソールで
  そのことを知らせます。`document.cookie` は常に空です
- [モックしたリクエスト](../writing-stories/mocking-data-and-modules/mocking-network-requests.md#without-a-service-worker)には、
  ページの中で応答します
- IndexedDB と Cache API の代わりはありません。使うコンポーネントの側で、エラーを処理してください
- 表示できるのは、1 つのストーリーかドキュメントページです。カタログ全体（`index.html`）は、この iframe では動きません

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

<!-- translated from: 47a291a8e876 -->
