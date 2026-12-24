# 切り抜きとプロフィール画像 {#cropping-and-profile-pictures}

`AvatarUpload` は人やチームの画像を登録する部品です。ファイルを選ぶところから保存までが入っています。`ImageCrop` と `useImageCrop` はその中で使っている切り抜きの枠で、表紙、バナー、商品の写真のように、決まった形に切り抜く画像ならどれにでも使えます。

## プロフィール画像 {#a-profile-picture}

```tsx file=src/ProfilePicture.tsx live=300
import { AvatarUpload } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProfilePicture() {
  const [src, setSrc] = useState<string>();

  async function save(picture: Blob) {
    // Send it where your app keeps pictures, then show the address it has there:
    // const { url } = await upload('/api/me/picture', picture);
    setSrc(URL.createObjectURL(picture));
  }

  return (
    <AvatarUpload
      name="Aiko Tanaka"
      src={src}
      onSave={save}
      onRemove={() => setSrc(undefined)}
      hint="PNG, JPEG or WebP"
    />
  );
}
```

- 画像の渡し方は 4 つあります。ボタンを押して端末のファイルから選ぶ、ファイルを画像の上に落とす、部品にフォーカスがある間に画像を貼り付ける、`camera` を付けて写真を撮る、の 4 つです。`accept` と `maxFileSize` はファイルに対する決まりで、ここで撮った写真が断られることはありません
- 画像を渡すとダイアログが開き、丸い枠の後ろに画像が出ます。使う人は画像を動かし、大きくし、回してから「保存」を押します
- `onSave` は結果を `Blob` で受け取ります。1 辺が `size` ピクセル（何も渡さなければ 512）の正方形で、形式は `type` に並べたうちブラウザーが書き出せる最初のもの（WebP、次に JPEG）です。どこへ送るかはアプリのコードで決めます。`fetch`、署名付きのアドレス、フォームのどれでもかまいません
- `onSave` の Promise が終わるまで、ボタンは待っている印になり、ダイアログは閉じられません。reject されたときは、合わせた画像のままダイアログが残り、保存できなかったことを伝えます。「保存」を押すともう一度試せます。`onRemove` の待ち方と失敗の伝え方も同じです
- 保存が終わると、新しい画像がすぐに出ます。サーバーでのアドレスが決まったら、それを `src` に渡します
- `square` はチーム、プロジェクト、会社に使います。角は丸いままです

### ブラウザーの外に出るもの {#what-leaves-the-browser}

ブラウザーの外に出るのは、`onSave` が受け取る小さな画像だけです。選んだファイルはブラウザーの中で読んで切り抜き、どこにも送りません。

- 新しいファイルはピクセルを 1 つずつ描いて作るので、元のファイルのほかの情報は入りません。写真が持っている撮った場所と時刻も、カメラの名前も入りません
- スマートフォンが横向きのまま保存した写真は、先に正しい向きに直します
- 大きな写真は表示する前に小さくします（長い辺を 4,096 ピクセルまで）。スマートフォンのメモリが足りなくならないようにするためです。そのため `maxFileSize` が要ることはあまりありません
- Safari 以外での HEIC のように、ブラウザーが開けない形式のときは、ダイアログの中に形式の名前を出して伝えます。Soroe UI は変換をしません。`decode` を渡せば、アプリがブラウザーの中で変換できます（[ブラウザーが知らない形式の画像](#pictures-the-browser-does-not-know)）。渡さないときは、使う人に別のファイルを選んでもらいます
- SVG は画像として描かれ、ピクセルになって出てきます。中のスクリプトは動きません

サーバーでも確かめてください。サーバーに届くのは、クライアントが送ったものなら何でもありえます。大きさを測り、形式をバイト列から読み、ほかの人に見せる画像ならファイルを書き直します。

<!-- props: AvatarUpload -->

## 好きな画像を切り抜く {#cutting-any-picture}

`useImageCrop` はファイルを読み、使う人が合わせた位置や大きさを持ちます。`ImageCrop` はそれをボタンとスライダーと一緒に描きます。`controls.toBlob()` は枠の中の部分を書き出します。

```tsx file=src/CoverCrop.tsx live=640
import { Button, ImageCrop, Stack, useImageCrop } from '@soroe/ui/react';
import { useState } from 'react';

// Your own file goes here: a `File` from a field, or an address such as '/hills.jpg'
const HILLS = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720"><rect width="960" height="720" fill="#bcd7f5"/>' +
    '<circle cx="720" cy="170" r="70" fill="#fff3c4"/><path d="M0 470 Q230 240 480 440 T960 370 V720 H0Z" fill="#3f8f6b"/></svg>',
)}`;

export default function CoverCrop() {
  const crop = useImageCrop(HILLS, { ratio: 16 / 9 });
  const [size, setSize] = useState('');

  async function save() {
    const cover = await crop.controls.toBlob({ width: 1280, type: ['image/webp', 'image/jpeg'] });
    setSize(`${cover.type}, ${Math.round(cover.size / 1024)} KB`);
  }

  return (
    <Stack gap="m" style={{ maxWidth: 420 }}>
      <ImageCrop crop={crop} label="Cover picture" />
      <Stack row gap="m">
        <Button tone="primary" disabled={crop.state.status !== 'ready'} onClick={save}>
          Use this part
        </Button>
        <span>{size}</span>
      </Stack>
    </Stack>
  );
}
```

- 最初の引数は `File`、`Blob`、アドレスのどれかです。ほかのサイトのアドレスは CORS のヘッダーを付けて送られている必要があります。付いていないと、ブラウザーはページにピクセルを読ませません
- `ratio` は枠の形で、幅を高さで割った値です。`ImageCrop` に `ratios` を渡すと、使う人がいくつかの形から選べます
- `round` を付けると、`Avatar` に出る丸い範囲が見えます。ファイルは正方形のままなので、あとで別の形でも表示できます
- `state.status` は `'empty'`、`'loading'`、`'ready'`、`'failed'` のどれかです。`'failed'` のときは `state.error.kind` に理由が入ります。`'unsupported'` には `format` が付き、もう 1 つは `'unreadable'` です。`ImageCrop` はどちらも枠の中に出し、アドレスから読んだ画像には「やり直す」も出します
- `toBlob` にはピクセルで表した `width`（渡さなければ、枠の中にあるピクセルをすべて書き出します）、`type`、0 から 1 までの `quality`、`background` を渡せます。`background` は JPEG の後ろに塗る色です。JPEG には透明なピクセルがありません

### ブラウザーが知らない形式の画像 {#pictures-the-browser-does-not-know}

iPhone の写真は HEIC であることが多く、ほとんどのブラウザーは HEIC を開けません。`AvatarUpload` の `decode` と、`useImageCrop` のオプションの `decode` には、[`Image`](./media.md#formats-the-browser-does-not-know) と同じ関数を渡せます。ファイルの場所を受け取り、ブラウザーが表示できる画像の場所か、PNG・JPEG・WebP の `Blob` を返す関数です。次の例は [heic-to](https://github.com/hoppergee/heic-to) を使います（LGPL-3.0、3 MB。HEVC には特許の条件もあります）。

```tsx nocheck
import { AvatarUpload, type ImageDecode } from '@soroe/ui/react';

const heic: ImageDecode = async (src) => {
  const { heicTo } = await import('heic-to');
  const file = await (await fetch(src)).blob();
  return heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
};

export default function Photo({ save }: { save: (picture: Blob) => Promise<void> }) {
  return (
    <AvatarUpload name="Aiko Tanaka" onSave={save} decode={heic} accept="image/*,.heic,.heif" />
  );
}
```

- 呼ばれるのはブラウザーが表示に失敗したあとだけです。1 つのファイルにつき 1 回呼ばれ、`retry()` でもう一度呼ばれます。終わるまでは読み込み中のままです
- 関数が例外を投げたときや、返したものもブラウザーが表示できないときは、`decode` がないときと同じようにダイアログの中で伝えます
- `accept` に拡張子も書いておくと、システムが画像だと知らないファイルも選べます

### 動かす・大きさを変える・回す {#moving-zooming-and-turning}

| 使うもの           | 動かす           | 大きさを変える          | 回す                                |
| ------------------ | ---------------- | ----------------------- | ----------------------------------- |
| 指かマウス         | ドラッグ         | 指 2 本、またはホイール | 指 2 本                             |
| ボタンとスライダー | 4 つの矢印       | `+`、`−`、スライダー    | 90 度ずつ回すボタンと「傾きを直す」 |
| キーボード         | そこでの矢印キー | そこでの矢印キー        | 「傾きを直す」の上での矢印キー      |

- どのジェスチャーにも、同じことをするボタンがあります。キーボードやスイッチで操作する人も、指 1 本しか使わない人も使えます。ドラッグが要る操作はありません
- 枠の中に画像以外のものが出ることはありません。どう動かしても回しても、画像は枠を覆う位置まで押し戻されるので、何もない角が保存されることはありません
- 指 2 本とホイールは、指やポインターのある場所を中心に画像を大きくします。指の下にあったものは指の下に残ります
- 指 2 本で画像が回るのは、指を 10 度より大きく回してからです。つまんだだけで画像が傾かないようにするためです
- 「左右を反転」は鏡に映した向きにし、「元に戻す」は 1 つ前に戻し、「最初に戻す」は始めたときの状態に戻します
- 読み上げソフトには操作で変わった結果として、画像の大きさと回した角度が伝わります

### 自分のボタン {#your-own-buttons}

`ImageCrop` は描き方の 1 つです。`ImageCrop` がすることは、すべて `controls` にあります。枠の幅を単位にした `moveBy(x, y)`、`zoomBy(times)`、`zoomTo(zoom)`、90 度ずつ回す `turn(1)` と `turn(-1)`、`tiltTo(degrees)`、`flip()`、`setRatio(ratio)`、`undo()`、`reset()`、`retry()` です。`state.crop` は今の合わせ方です。`x` と `y` は枠の真ん中に来る画像の点を 0 から 1 で表し、`zoom` は入るだけ全部を見せているときが 1、`rotation` の単位は度です。`state.tilt` はそのうち `tiltTo` で決めた分で、-45 から 45 までの値です。自分でスライダーを作るときの値に使います。`state.crop` を取っておいて `start` に渡すと、あとで続きから始められます。

<!-- props: ImageCrop -->

<!-- translated from: ca96e231870e -->
