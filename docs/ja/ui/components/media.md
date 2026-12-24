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

## たくさんの画像 {#many-pictures}

`Gallery` は画像を格子に並べます。列は入るだけできます。押すと 1 枚が大きく表示され、そこからはボタン、左右の矢印キー、指でほかの画像に
移れます。Escape、隅のボタン、画像の外を押すと閉じます。

```tsx file=src/Trip.tsx live=320
import { Gallery } from '@soroe/ui/react';

// Your own files go here: '/trip/hills.jpg'
const drawing = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="${color}"/>` +
      '<circle cx="500" cy="96" r="44" fill="#fff3c4"/><path d="M0 250 Q150 120 320 230 T640 190 V360 H0Z" fill="#3f8f6b"/></svg>',
  )}`;

const PICTURES = [
  { src: drawing('#bcd7f5'), alt: 'Green hills in the morning', caption: 'The first morning.' },
  { src: drawing('#f6c9a0'), alt: 'Green hills at dusk' },
  { src: drawing('#1f2a44'), alt: 'Green hills at night' },
];

export default function Trip() {
  return (
    <div style={{ maxWidth: 420 }}>
      <Gallery label="Photos of the trip" pictures={PICTURES} ratio={4 / 3} />
    </div>
  );
}
```

- どの画像にも、その画像の `alt` を書きます。`caption` を書くと、大きく表示した画像の下に 1 行出ます
- `thumb` には格子用の小さいファイルを書きます。大きいファイルは、開いたときにだけ読み込まれるようになります
- `column` で格子の中の画像の最小の幅を、`ratio` で形を決めます

<!-- props: Gallery -->

## スライド {#slides}

`Carousel` は横に並んだスライドを、スクロールして見ていく部品です。指やホイールで動き、ボタンと点でも、行にフォーカスがある間は
矢印キーでも動きます。スワイプでしかできない操作はありません。

```tsx file=src/Offers.tsx live=260
import { Card, Carousel, Heading, Muted, Stack } from '@soroe/ui/react';

const OFFERS = [
  { name: 'House blend', price: '$12' },
  { name: 'Dark roast', price: '$14' },
  { name: 'Decaf', price: '$13' },
  { name: 'Reserve', price: '$18' },
];

export default function Offers() {
  return (
    <div style={{ maxWidth: 420 }}>
      <Carousel
        label="Offers"
        perView={2}
        slides={OFFERS.map(({ name, price }) => (
          <Card key={name}>
            <Stack gap="s">
              <Heading level={3}>{name}</Heading>
              <Muted>{price}</Muted>
            </Stack>
          </Card>
        ))}
      />
    </div>
  );
}
```

- 同じ種類のものが少しあり、1 つずつ見られれば足りるときに使います。全員に見てほしいものは 2 枚目に置きません。
  2 枚目まで見ない人が多いからです
- `perView` でいくつかを横に並べて見せます。狭い場所では少なくします
- `autoplay` を付けると、その秒数ごとに自動で次へ進みます。中の最初のボタンで止められ、ポインターかフォーカスが中にある間は待ち、
  端末で動きを減らす設定にしている人には始めません。スライドが飾りでないなら、
  付けないでください

<!-- props: Carousel -->

## 動画 {#a-video}

`Video` は自前のボタンを持つプレイヤーで、どのブラウザーでも同じ見た目になります。`title` は何の動画かを読み上げソフトに伝えるもので、
必ず渡します。

```tsx file=src/Lesson.tsx
import { Video } from '@soroe/ui/react';

export default function Lesson() {
  return (
    <Video
      title="How to brew"
      sources={[
        { src: '/brew.webm', type: 'video/webm' },
        { src: '/brew.mp4', type: 'video/mp4' },
      ]}
      poster="/brew.jpg"
      tracks={[{ src: '/brew.en.vtt', lang: 'en', label: 'English' }]}
    />
  );
}
```

- ボタンは画面の下に出たままなので、画面に重ならず、隠れもしない。再生、10 秒戻す・進める、時間の線、音量、速度、全画面がある
- `tracks` を渡すと字幕のメニューが出る。ファイルは WebVTT
- ブラウザーの小さいウィンドウ（Picture in Picture）のボタンは、ブラウザーが対応しているときだけ出る。このウィンドウは
  ほかのタブやアプリの上にも残る。自分のページの隅に動画を残すには、下の小さいウィンドウを使う
- `onTheaterChange` を渡すとシアター表示のボタンが出る。プレイヤーにあるのはボタンだけで、ページが幅を広げて `theater` を渡し返す
- 左か右の 3 分の 1 をダブルクリックかダブルタップすると、戻るか進む。真ん中なら全画面になる。同じ操作がボタンとキーにもあるので、
  ダブルタップをしなくても使える
- `autoPlay` が動くのは `muted` を付けたときだけ。ブラウザーは音の出る動画を自動では再生しない

キーは、フォーカスがプレイヤーの中にあるときに使えます。音量と時間の線には専用のキーがあるので、フォーカスがそこにあるときは使えません。

| キー        | 動き                                           |
| ----------- | ---------------------------------------------- |
| スペース、K | 再生する、止める                               |
| J、L        | `skipSeconds`（10 秒）だけ戻す、進める         |
| 左、右      | 5 秒戻す、進める                               |
| 上、下      | 音を大きくする、小さくする                     |
| M           | 音を消す、出す                                 |
| F           | 全画面                                         |
| C           | 字幕                                           |
| T           | シアター表示（`onTheaterChange` を渡したとき） |
| I           | ブラウザーの小さいウィンドウ                   |
| 0〜9        | 動画の 10 分のいくつかの位置へ                 |
| `<`、`>`    | 遅くする、速くする                             |

<!-- props: Video -->

### 動画の形式 {#video-formats}

ブラウザーが再生するのは対応している形式だけで、これはどのプレイヤーでも変わりません。`sources` には、同じ動画のいくつかの形式を
良いものから順に書きます。ブラウザーは再生できる最初のものを再生します。2026 年 12 月の時点では次のとおりです。

| 形式                | 再生できるところ                                                   |
| ------------------- | ------------------------------------------------------------------ |
| MP4（H.264 と AAC） | すべてのブラウザー。`sources` の最後に置いておく                   |
| WebM（VP9 と Opus） | Chrome、Edge、Firefox、Safari 16（iPhone は 17.4）                 |
| AV1（MP4 か WebM）  | Chrome、Edge、Firefox。Safari は、ハードウェアで再生できる端末だけ |
| HEVC（H.265）       | Safari。ほかは、端末が再生できるときだけ（Firefox は 137 から）    |
| Ogg（Theora）       | Chrome と Firefox が 2024 年に外した。使わない                     |
| HLS（`.m3u8`）      | Safari と、Chrome 142 から。ほかは、`attach` にライブラリーを渡す  |
| DASH（`.mpd`）      | 自分で再生するブラウザーはない。`attach` にライブラリーを渡す      |
| AVI、WMV、FLV、MPEG | どのブラウザーも再生しない                                         |

どのファイルも再生できないとき、プレイヤーは形式の名前を伝えて、最初のファイルをダウンロードするリンクを出します。`fallback` を渡すと
このメッセージの代わりになります。`onError` は、理由を `'unsupported'`・`'decode'`・`'network'`・`'aborted'`
のどれかでアプリに伝えます。
`error` を渡すと、ボタンはそのままで文だけが変わります。つないだライブラリーの失敗のように、プレイヤーには分からない失敗もこれで伝え、
`onRetry` で消します。

### ブラウザーが対応していない形式 {#formats-the-browser-does-not-know}

Soroe UI に変換のライブラリーは入っていません。大きいうえに、先に読んでおくライセンスや特許の条件があるものもあるからです。代わりに、
アプリが自分のライブラリーを差し込める所が 2 つあります。どちらも、ブラウザーが失敗したあとにだけ呼ばれます。その形式に対応している
ブラウザーは、ライブラリーを読み込みません。

`Image` の `decode` は、ファイルの場所を受け取り、ブラウザーが表示できるものを返します。返すのは場所か、PNG・JPEG・WebP の `Blob` です。
そのあいだ、箱は読み込み中の見た目のままです。関数が例外を投げると、画像はほかの失敗と同じ扱いになります。次の例は
[utif2](https://github.com/photopea/UTIF.js)（MIT）で TIFF を読みます。HEIC も [heic-to](https://github.com/hoppergee/heic-to)
（LGPL-3.0、3 MB。HEVC には特許の条件がある）のようなライブラリーで同じように読めます。

```tsx nocheck
import { Image, type ImageDecode } from '@soroe/ui/react';

const tiff: ImageDecode = async (src) => {
  const UTIF = await import('utif2');
  const bytes = await (await fetch(src)).arrayBuffer();
  const [page] = UTIF.decode(bytes);
  if (page === undefined) throw new Error('no picture in the file');
  UTIF.decodeImage(bytes, page);
  const canvas = new OffscreenCanvas(page.width, page.height);
  const pixels = new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(page)), page.width, page.height);
  canvas.getContext('2d')?.putImageData(pixels, 0, 0);
  return canvas.convertToBlob({ type: 'image/png' });
};

export default function Scan() {
  return <Image src="/scan.tiff" alt="The signed form" width={800} height={1100} decode={tiff} />;
}
```

`Video` の `attach` は配信のためのものです。ブラウザーが `sources` のどれも再生できないとき、video 要素とファイルを 1 つずつ受け取ります。
対応しているファイルならライブラリーを動かして、止めるための関数を返します。対応していないファイルなら何も返しません。次の例は
[hls.js](https://github.com/video-dev/hls.js)（Apache-2.0）で HLS を再生します。DASH も専用のライブラリーで同じようにできます。
Safari と新しい Chrome は HLS を自分で再生するので、この関数は呼ばれません。

```tsx nocheck
import { Video, type VideoAttach } from '@soroe/ui/react';

const hls: VideoAttach = (video, source) => {
  if (!source.src.endsWith('.m3u8')) return undefined;
  let player: { destroy: () => void } | undefined;
  let stopped = false;
  void import('hls.js').then(({ default: Hls }) => {
    if (stopped || !Hls.isSupported()) return;
    const made = new Hls();
    made.loadSource(source.src);
    made.attachMedia(video);
    player = made;
  });
  return () => {
    stopped = true;
    player?.destroy();
  };
};

export default function Live() {
  return (
    <Video
      title="Harbor, live"
      sources={[{ src: '/harbor.m3u8', type: 'application/vnd.apple.mpegurl' }]}
      attach={hls}
    />
  );
}
```

どちらも本物の TIFF・HEIC・HLS のファイルを使い、Chromium で確かめました。どこまで読めるかはライブラリーで決まります。utif2 は、RGB の TIFF は
正しく描きましたが、YCbCr の TIFF はノイズになりました。自分のファイルで試してください。AVI や WMV のようなファイルは事情が違います。ブラウザーの
中で再生できる形式に変えると、何メガバイトものコードが要り、動画の長さよりずっと時間がかかります。これはページを出す前の
サーバーの仕事です。

画像も同じです。2026 年 12 月の時点では次のとおりです。

| 形式                          | 表示できるところ                                               |
| ----------------------------- | -------------------------------------------------------------- |
| JPEG、PNG、GIF、SVG、BMP、ICO | すべてのブラウザー                                             |
| WebP                          | すべてのブラウザー（Safari は 14 から）                        |
| AVIF                          | すべてのブラウザー（Chrome 85、Firefox 113、Safari 16.4 から） |
| JPEG XL                       | Safari 17、Chrome 155、Firefox 158。Edge は未対応              |
| HEIC                          | Safari 17 だけ。ほかは、`decode` に変換の関数を渡す            |
| TIFF                          | Safari だけ。ほかは、`decode` に変換の関数を渡す               |

## 再生を続ける小さいウィンドウ {#a-small-window-that-keeps-playing}

`MiniWindowHost` は、使う人がスクロールして先を読んでも、ほかのページを開いても、動画やプレイヤーや通話を隅で続けます。
`UiProvider` の中で、ページ全体を 1 回だけ囲みます。`useMiniWindow().show()` で再生するものを渡し、`MiniWindowSlot` で
その中身のページの中の置き場所を示します。

```tsx file=src/Watch.tsx live=320
import { Button, MiniWindowHost, MiniWindowSlot, useMiniWindow } from '@soroe/ui/react';

function Talk() {
  const mini = useMiniWindow();
  const play = () =>
    mini.show({
      name: 'talk',
      title: 'Harbor talk',
      ratio: '16 / 9',
      content: <p style={{ margin: 'auto' }}>Playing</p>,
    });
  return (
    <MiniWindowSlot name="talk">
      <Button onClick={play}>Play</Button>
    </MiniWindowSlot>
  );
}

export default function App() {
  return (
    <MiniWindowHost>
      <Talk />
      <div style={{ height: 600 }} />
    </MiniWindowHost>
  );
}
```

- 置き場所の半分が画面に見えている間、中身はそこにあります。スクロールして見えなくなるか、置き場所のないページに移ると、隅へ移ります
- 隅にある間は `title` とボタンの並んだバーが付きます。ボタンは元の場所に戻す、別の隅へ動かす、大きくする・小さくする、閉じるです。
  バーはドラッグもできますが、ドラッグでしかできない操作はありません
- 中身は `MiniWindowHost` が 1 回だけ描き、文書の中で動かしません。動画は最初からにならず、中に入力した文字も残ります
- 別の `name` で `show()` を呼ぶと、その中身に入れ替わります。同じ `name` なら、中身を新しくするだけです
- 「元の場所に戻す」は置き場所までスクロールします。置き場所のあるページが開いていないときは `onReturn` を呼ぶので、そこでそのページへ
  移ります。どちらも無ければ、このボタンは出ません
- 閉じると中身が消え、`onClose` が呼ばれます。置き場所には再生を始めるボタンなどの元の子がまた出ます
- 中身は文書の中でページのあとにあります。置き場所には、キーボードのフォーカスが来たときだけ見えるボタンがあり、押すとフォーカスが
  中身へ移ります

ブラウザーが箱を別の箱の上に重ねたままにできる場合（CSS anchor positioning。Chrome 125、Firefox 147、Safari 26）、中身は
スクリプトなしで置き場所に付いていきます。ページの中のスクロールする部分でも同じです。古いブラウザーではスクリプトが動かすので、
速くスクロールすると少し遅れることがあります。

<!-- props: MiniWindowHost -->

<!-- props: MiniWindowSlot -->

## ほかの形 {#other-shapes}

- 名前のある顔やロゴ: [`Avatar`](./data.md)
- 使う人が切り抜いたり回したりする画像、プロフィール画像: [切り抜きとプロフィール画像](./cropping.md)
- 形を保ちたい動画、地図、フレーム: [`AspectRatio`](./layout.md#a-box-that-keeps-its-shape)

<!-- translated from: c768cd81b9a9 -->
