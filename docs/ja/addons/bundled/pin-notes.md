# ピン留めメモ（Pin notes）

_0.1.0-alpha.5 より後に追加（[新着情報](../../whats-new.md)）。_

pin-notes アドオンはデザインを確認するときに使います。ストーリーの要素を指して直したいことを書き、すべてのメモを
Markdown でコピーして、プルリクエストや issue、AI エージェントに渡せます。

![キャンバスのカードに付いた番号のピンと、メモパネル。メモ、付けた要素、「Markdown でコピー」ボタンがある](../../../images/ja/pin-notes.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/pin-notes'] });
```

**Storybook との違い**: Storybook にこのようなアドオンはありません。以前の `@storybook/addon-notes` はストーリーファイルに
書いた文章を表示するものでした。その用途には[ドキュメントページ](../../writing-docs/index.md)を使ってください。

## メモを書く {#writing-a-note}

1. ツールバーの**メモを付ける**ボタン（ショートカット `N`）を押します。
2. 要素をクリックします。このクリックはストーリーには届きません。キーボードでは `Tab` で要素に移動して `Enter` を押します。
   やめるときは `Escape` を押します。
3. **メモ**パネルに書いて、**メモを追加**か `Ctrl`/`⌘` + `Enter` を押します。

メモを付けた要素には、メモの番号のピンが出ます。パネルには全ストーリーのメモが並び、今のストーリーのものが先頭に来ます。
ほかのストーリーの名前をクリックすると、そのストーリーが開きます。

## メモを渡す {#handing-the-notes-on}

**Markdown でコピー**を押すと、全ストーリーのメモをコピーします。それぞれのメモには対象の要素と、キャンバスの大きさと、
ストーリーへのリンクが付きます。リンクを開くと、メモを書いたときの args と globals でストーリーが表示されます。

```md
### Button / Primary

`src/Button.stories.tsx`

1. The text is hard to read. Use the darker blue.
   - Element: `button.acme-btn` “Save”, `#storybook-root > button`
   - Canvas: 375×667, [Open the story](https://example.com/?path=/story/button--primary&globals=theme:dark)
```

リンクには今見ているカタログのアドレスが入ります。ほかの人にもリンクを開いてもらうなら、`localhost` ではなく、
その人が開けるカタログでメモを書いてください。

## 制限 {#limits}

- メモはカタログのアドレスごとに、お使いのブラウザーに保存されます。渡すまでほかの人には見えません。返信の機能は無いので、
  話し合いは貼り付けた先でしてください。
- ピンはストーリーの中の位置で要素を探します。ほかと重ならない `id` か `data-testid` があればそれを使い、無ければ要素の
  並び順を使います。マークアップが変わると、別の要素にピンが付くことがあります。要素が見つからないピンは表示されません。
- メモを付けられるのは、今のストーリーの要素だけです。ドキュメントページの要素と、[比較](../../sharing/compare.md)で並べた
  もう一方のバージョンの要素には付けられません。

<!-- translated from: 772deff1aa55 -->
