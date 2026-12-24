# 画面の一部を画像で保存する

`PictureButton` は、ページの中の要素を画像として保存したり、コピーしたりするボタンです。報告に載せるグラフや、共有するカードに使えます。画像はブラウザーの中で作り、どこにも送りません。

## ボタン {#the-button}

```tsx file=src/Report.tsx live=300
import { Card, Heading, PictureButton } from '@soroe/ui/react';

export default function Report() {
  return (
    <>
      <div id="report">
        <Card>
          <Heading level={2}>Seats sold this week</Heading>
          <p>201 of 300</p>
        </Card>
      </div>
      <PictureButton target="#report" name="seats" margin={16} />
    </>
  );
}
```

- **PNG** と **WebP** は、ページと同じ見た目になります。縦横とも画面の 2 倍の画素数で、`scale` で変えられます。Safari は WebP を書き出せません
- **SVG** は図形と文字でできていて、デザインツールで分解して編集できます。CSS の見た目をすべて表せるわけではないので、入らなかったものを保存後に表示します
- **コピー**は、PNG をクリップボードに入れます

並べる操作は `actions` で選びます。1 つならボタンを押すとすぐに実行し、2 つ以上ならメニューを開きます。`margin` で周りに余白を取ると、要素の影まで画像に入ります。`background` は背景の色です。指定しなければ、要素が何も塗っていない所は透明になります。

要素の中に置いても、このボタンは画像に入りません。ほかにも外したいものがあれば、`data-soroe-no-picture` を付けてください。その場所は空いたままになります。

<!-- props: PictureButton -->

## フレームワークを使わない場合 {#without-a-framework}

`@soroe/ui/picture` を使うと、ボタンもフレームワークもなしで同じ画像を作れます。

```ts nocheck
import { pictureOf, savePicture } from '@soroe/ui/picture';

const chart = document.querySelector('#chart');

// Saves chart.png
await savePicture(chart, 'chart', { margin: 16, background: '#fff' });

// The file, to send it or show it
const { blob, skipped } = await pictureOf(chart, { format: 'svg' });
```

`skipped` には、要素にあって SVG では表せなかったものの名前が英語で入ります。

## 知っておくこと {#what-to-know}

- 別のオリジンの画像は、そのサーバーがページに読み取りを許している場合（CORS）だけ入ります。それ以外は抜けます
- SVG に入るのはフォントの名前だけで、フォント自体は入りません。同じ見た目になるのは、そのフォントが入っている環境だけです
- `<iframe>` の中は画像に入りません
- とても大きな要素では画素数を減らします。4096 × 4096 を超える canvas をスマートフォンが受け付けないためです

<!-- translated from: c64e7d2dffb6 -->
