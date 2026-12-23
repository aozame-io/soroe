# 画像と動画（Pictures and video）

## 画像 {#a-picture}

`Image` は、読み込んでいる間も場所を取っておき、読み込めなかったときはそれを伝え、大きく表示もできる `<img>` です。

```tsx file=src/Cover.tsx live=260
import { Image } from '@soroe/ui/react';

// Your own file goes here: '/hills.jpg'
const HILLS = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#bcd7f5"/>' +
    '<circle cx="500" cy="96" r="44" fill="#fff3c4"/><path d="M0 250 Q150 120 320 230 T640 190 V360 H0Z" fill="#3f8f6b"/></svg>',
)}`;

export default function Cover() {
  return (
    <div style={{ maxWidth: 320 }}>
      <Image
        src={HILLS}
        alt="Green hills under a pale sun"
        ratio={16 / 9}
        caption="The hills behind the roastery."
        zoom
      />
    </div>
  );
}
```

- `alt` は必ず書きます。`alt` の無い `Image` は TypeScript がエラーにします。画像に何が写っているかを短い言葉で書いてください。`alt=""` にするのは、
  横の文章に画像が何も足さないときだけです。同じことを言う見出しの横の絵などが当たります
- `ratio` か、ファイルの `width` と `height` を渡します。場所が取られるので、画像が届いたときにページが動きません。
  `ratio` を渡すと画像は箱いっぱいに広がり、端が切れます（`fit="contain"` にすると全体が出ます）。`width` と `height` を渡すと
  元の形のまま出ます
- 画像は窓に近づいたときに読み込まれます。ページの上にある主な画像には `eager` を付けて、待たせないようにします
- `caption` は画像の下の 1 行です。`alt` の代わりにはなりません

## 大きく表示する {#showing-it-large}

`zoom` を付けると画像がボタンになり、押すと窓に入る大きさまで大きく表示されます。Escape、隅のボタン、画像の外を押すと閉じて、
フォーカスは画像に戻ります。`zoomSrc` にはより大きいファイルを書けます。開いたときにだけ読み込まれるファイルです。

開け閉めは [`Dialog`](./overlays.md) と同じくブラウザーがするので、サーバーが書いたページでも動きます。

## ほかの形式 {#other-formats}

AVIF や WebP のような新しい形式はファイルが小さくなりますが、どのブラウザーもすべての形式を表示できるわけではありません。`sources` には
同じ画像の別の形式を、良いものから順に書きます。ブラウザーは表示できる最初のものを使い、ほかは読み込みません。どれも表示できなければ
`src` を使うので、`src` には JPEG か PNG を書いておきます。

```tsx file=src/Hero.tsx
import { Image } from '@soroe/ui/react';

export default function Hero() {
  return (
    <Image
      src="/hills.jpg"
      sources={[
        { src: '/hills.avif', type: 'image/avif' },
        { src: '/hills.webp', type: 'image/webp' },
      ]}
      alt="Green hills under a pale sun"
      ratio={16 / 9}
      eager
    />
  );
}
```

## 読み込めないとき {#when-it-does-not-load}

ファイルが届くまで箱は灰色になります。読み込めなかったときは、その場所にアイコンと `alt` が出ます。`fallback` を渡すと、
代わりに別のものを置けます。

```tsx file=src/Portrait.tsx
import { Button, Image } from '@soroe/ui/react';

export default function Portrait({ src, onRetry }: { src: string; onRetry: () => void }) {
  return (
    <Image
      src={src}
      alt="Aiko at the counter"
      width={400}
      height={500}
      fallback={<Button onClick={onRetry}>Try again</Button>}
    />
  );
}
```

`onRetry` を渡すと、`alt` の下に、同じファイルをもう一度読み込むボタンが出ます。`src` が変わったときも、新しいファイルを読み込み直します。`onLoad` と `onError` でアプリに伝わります。

<!-- props: Image -->

## ほかの形 {#other-shapes}

- 名前のある顔やロゴ: [`Avatar`](./data.md)
- 形を保ちたい動画、地図、フレーム: [`AspectRatio`](./layout.md#a-box-that-keeps-its-shape)

<!-- translated from: b7fe4dd5671e -->
