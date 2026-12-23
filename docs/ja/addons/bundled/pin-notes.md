# ピン留めメモ（Pin notes）

_0.1.0-alpha.4 より後に追加（[新着情報](../../whats-new.md)）。_

pin-notes アドオンは、デザインを見て回るときに使います。ストーリーの要素を指して、直したいことを書き、すべてのメモを
Markdown でコピーして、プルリクエストや issue、AI エージェントに渡せます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/pin-notes'] });
```

**Storybook との違い**: Storybook にこのようなアドオンはありません。以前の `@storybook/addon-notes` は、ストーリーファイルに
書いた文章を表示するものでした。その用途には[ドキュメントページ](../../writing-docs/index.md)を使ってください。

## メモを書く {#writing-a-note}

1. ツールバーの**メモを付ける**ボタン（ショートカット `N`）を押します。
2. 要素をクリックします。キーボードでは、`Tab` で移動して `Enter` を押します。`Escape` でやめます。このクリックは
   ストーリーには届きません。
3. **メモ**パネルに書いて、**メモを追加**か `Ctrl`/`⌘` + `Enter` を押します。

要素に、メモの番号が付いたピンが出ます。パネルには全ストーリーのメモが並び、今のストーリーのものが先頭に来ます。
ほかのストーリーの名前をクリックすると、そのストーリーが開きます。

## メモを渡す {#handing-the-notes-on}

**Markdown でコピー**を押すと、全ストーリーのメモをコピーします。それぞれに、どの要素の話か、キャンバスの大きさ、
そのときの args と globals が入ったストーリーへのリンクが付きます。

```md
### Button / Primary

`src/Button.stories.tsx`

1. The text is hard to read. Use the darker blue.
   - Element: `button.acme-btn` “Save”, `#storybook-root > button`
   - Canvas: 375×667, [Open the story](https://example.com/?path=/story/button--primary&globals=theme:dark)
```

リンク先は、今見ているカタログのアドレスです。相手にも開いてもらうなら、`localhost` ではなく、相手が開けるカタログで
メモを書いてください。

## 制限 {#limits}

- メモは、カタログのアドレスごとに、お使いのブラウザーに保存されます。渡すまでほかの人には見えません。返信の機能は無いので、
  話し合いは貼り付けた先でしてください。
- ピンは、ストーリーの中の場所で要素を探します。ほかと重ならない `id` か `data-testid` があればそれを、無ければ要素の並び順を
  使います。マークアップが変わると、別の要素に付くことがあります。要素が見つからないピンは隠れます。
- 指せるのは、今のストーリーの要素だけです。ドキュメントページと、[比較](../../sharing/compare.md)の相手側の要素は指せません。

<!-- translated from: 778ab94ce53e -->
