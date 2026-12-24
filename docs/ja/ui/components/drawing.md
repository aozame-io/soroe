# 写真やページへの書き込み

`DrawArea` の中に入れたものには、線や文字を書き込めます。壊れた所の写真、PDF のページ、図面、下書きなどに使えます。道具はペン、直線、矢印、四角、丸、文字、消しゴムで、元に戻す操作とやり直しもできます。

書いた人の名前と返信が付くコメントには [`CommentArea`](./comments.md) があります。あとから図形を動かしたりつないだりする図には、[図のエディター](../diagram.md)を使ってください。

## 書き込める写真 {#a-photo-to-draw-on}

```tsx file=src/Repair.tsx live=420
import { DrawArea, type DrawShape } from '@soroe/ui/react';
import { useState } from 'react';

const PHOTO =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="600" height="300"%3E%3Crect width="600" height="300" fill="%23bcd7f5"/%3E%3Cpath d="M0 220 Q200 90 380 190 T600 150 V300 H0Z" fill="%236fb38f"/%3E%3C/svg%3E';

export default function Repair() {
  const [notes, setNotes] = useState<readonly DrawShape[]>([]);
  return (
    <DrawArea label="Photo of the hill" value={notes} onChange={setNotes} defaultTool="pen">
      <img src={PHOTO} alt="A hill" />
    </DrawArea>
  );
}
```

書き込みはふつうのデータです。JSON で保存し、`value` に渡すとまた表示されます。位置は書き込む相手の幅の 1000 分の 1 を単位にするので、どの大きさでも合います。`value` を渡さなければ、書き込みは部品が持ちます。

- 指で書き込んでいる間も、2 本の指でページをスクロールできます。一度ペンを使うと、画面に触れた手では書き込まれません
- Shift を押している間、直線と矢印は 45° ごとの向きになり、四角と丸は縦と横が同じ長さになります
- フォーカスがバーか書き込みの上にあるとき、<kbd>Ctrl</kbd> か <kbd>⌘</kbd> と <kbd>Z</kbd> で元に戻せます
- キーボードでは、矢印キーで印を動かします。<kbd>Enter</kbd> で書き始め、もう一度押すと書き終わります。<kbd>Esc</kbd> で道具を置きます

最初はどの道具も選ばれていないので、写真の上でも指 1 本でページをスクロールできます。`defaultTool` で変えられます。

<!-- props: DrawArea -->

## 見るだけにする {#only-to-look-at}

`readOnly` を付けるとバーが出ません。書き込みの下にあるリンクやボタンも使えます。

```tsx nocheck
<DrawArea label="Photo of the hill" value={report.notes} readOnly>
  <img src={report.photo} alt="A hill" />
</DrawArea>
```

## 画像にする {#as-a-picture}

`drawingSvg` は書き込みを SVG にします。たとえば、キャンバスで写真に重ねるには次のようにします。

```ts nocheck
import { drawingSvg } from '@soroe/ui/react';

const svg = drawingSvg(notes, { width: photo.naturalWidth, height: photo.naturalHeight });
const drawing = new Image();
drawing.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
await drawing.decode();
context.drawImage(photo, 0, 0);
context.drawImage(drawing, 0, 0);
```

## フレームワークなしで使う {#without-a-framework}

`@soroe/ui/draw` には、部品やバー、フレームワークなしで使える同じ機能が入っています。書き込む要素には `position: relative` が要ります。

```ts nocheck
import { drawOnArea } from '@soroe/ui/draw';

const board = drawOnArea(photoBox, {
  name: () => 'Photo of the hill',
  label: () => 'Text',
  changed: (shapes) => localStorage.setItem('notes', JSON.stringify(shapes)),
  can: ({ undo }) => undoButton.toggleAttribute('disabled', !undo),
});
board.load(JSON.parse(localStorage.getItem('notes') ?? '[]'));
board.take({ tool: 'pen', color: '#e5232e', width: 4 });
board.act('undo');
board.stop();
```

`drawOnPage` は、共有した画面を見せている間に、ページ全体に書き込むためのものです。図形は、書いたときに下にあった要素に付いて動き、ページを閉じると消えます。Soroe の[書き込みアドオン](../../addons/bundled/draw.md)が使っています。

## できないこと {#what-it-does-not-do}

- 書いた図形を、あとから動かしたり変えたりすること。消すか、元に戻してください
- 図形の一部だけを消すこと。消しゴムは図形を丸ごと消します
- 幅によって折り返しが変わる文章に、書き込みの位置を合わせ続けること。縦と横の比が変わらないもののための部品です
- 複数の端末から同時に書き込むこと

<!-- translated from: 23a189d9a625 -->
