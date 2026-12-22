# Highlight

Highlight は描画したストーリーの要素を枠で囲みます。アクセシビリティのパネルが問題のある要素を示すのに使っていて、
アドオンも好きな要素を示すのに使えます。Storybook の `storybook/highlight` と同じイベント API で、
`@soroe/soroe/highlight` からエクスポートしています。

```ts file=src/highlightButtons.ts
import { HIGHLIGHT, REMOVE_HIGHLIGHT, SCROLL_INTO_VIEW } from '@soroe/soroe/highlight';
import { addons } from '@soroe/soroe/preview-api';

const channel = addons.getChannel();

export function showButtons(): void {
  channel.emit(HIGHLIGHT, {
    id: 'my-addon/buttons',
    selectors: ['button'],
    styles: { outline: '2px solid orange' },
  });
  channel.emit(SCROLL_INTO_VIEW, 'button');
}

export function hideButtons(): void {
  channel.emit(REMOVE_HIGHLIGHT, 'my-addon/buttons');
}
```

| イベント               | ペイロード                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `HIGHLIGHT`            | `{ id, selectors, styles?, hoverStyles?, focusStyles?, keyframes?, priority?, menu? }` |
| `REMOVE_HIGHLIGHT`     | 取り除く `id`                                                                          |
| `RESET_HIGHLIGHT`      | 無し。すべてのハイライトを取り除く                                                     |
| `SCROLL_INTO_VIEW`     | セレクター                                                                             |
| `HIGHLIGHT_MENU_CLICK` | `clickable` なメニュー項目が選ばれたときに送り返される                                 |

`menu` を渡すと、囲んだ要素をクリックしたときに、自分の項目を並べたポップオーバーが出ます。ハイライトは、ダイアログや
ポップオーバーより手前のトップレイヤーに描かれ、別のストーリーを選ぶと消えます。

キーボードでは、メニューのある要素に Tab で移り、Enter かスペースでメニューを開き、Escape で閉じます。

一部のストーリーで無効にするには `parameters.highlight.disable` を、全体で無効にするには
`features: { highlight: false }` を使います。

<!-- translated from: 3a25703c44a5 -->
