# カメラ

`PhotoCamera` は写真を撮り、`CodeScanner` は QR コードとバーコードを読み取ります。どちらもブラウザーの中で動き、写真も読み取った文字もアプリに渡すだけで、どこにも送りません。

## 写真を撮る {#take-a-photo}

```tsx file=src/ReceiptPhoto.tsx
import { PhotoCamera, type Photo } from '@soroe/ui/react';

export default function ReceiptPhoto() {
  const upload = async ({ blob }: Photo) => {
    const form = new FormData();
    form.append('receipt', blob, 'receipt.jpg');
    await fetch('/receipts', { method: 'POST', body: form });
  };
  return (
    <div>
      <PhotoCamera label="Receipt" onPhoto={(photo) => void upload(photo)} />
      <input type="file" accept="image/*" aria-label="Or choose a file" />
    </div>
  );
}
```

- 最初の 1 回は、ボタンを押したあとにブラウザーがカメラの許可を尋ねます。`autoStart` を付けると、部品がページに置かれたときに尋ねます。ボタンを押して開くダイアログの中で使います
- 撮った写真は、使う人が見てから、使うか撮り直すかを選びます。`continuous` を付けると、撮るたびに写真が `onPhoto` に渡り、カメラは映ったままになります
- 最初に使うのは背面のカメラです。`side="front"` にすると、使う人が映る前面のカメラから始まり、鏡のように左右を逆にして映します。写真は、写った文字を読めるように、左右を逆にしません
- ライトのボタンとカメラを切り替えるボタンは、端末にあるときだけ出ます
- 使う人が閉じたとき、写真を使うと決めたとき、部品がページから無くなったときに、カメラは止まります
- 上の例のファイルの欄のように、ほかの方法もいつも用意します。断る人もいて、カメラの無いパソコンもあります

<!-- props: PhotoCamera -->

`Photo` の中身は、`blob` と、その `width` と `height` です。映像から取り出した 1 枚で、カメラが出せれば 1,920 × 1,080 ピクセルになります。撮った場所の情報は入りません。スマートフォンのカメラの画素をすべて使いたいときは、カメラのアプリが開く `<input type="file" accept="image/*" capture="environment">` を使います。

人の画像には [`AvatarUpload`](./cropping.md) を使います。カメラが付いていて、写真の切り抜きもできます。

## コードを読み取る {#read-a-code}

自分でコードを読み取れるブラウザーは一部だけで、Android の Chrome と、Mac の Chrome と Edge です。Windows の Chrome と Edge、Firefox、iPhone のすべてのブラウザーは読み取れません。そうしたブラウザーのために、読み取りのライブラリを読み込みます。次の例では [barcode-detector](https://github.com/Sec-ant/barcode-detector)（MIT）を使います。約 1 MB の WebAssembly が付いてきます。

```sh
bun add barcode-detector
```

```tsx nocheck
import { CodeScanner, type CodeKind } from '@soroe/ui/react';

const loadDetector = async (kinds: CodeKind[]) => {
  const { BarcodeDetector } = await import('barcode-detector/ponyfill');
  return new BarcodeDetector({ formats: kinds });
};

export default function Ticket({ onTicket }: { onTicket: (number: string) => void }) {
  return (
    <CodeScanner
      label="Ticket"
      kinds={['qr_code']}
      loadDetector={loadDetector}
      onScan={({ text }) => onTicket(text)}
    />
  );
}
```

- `loadDetector` が呼ばれるのは、ブラウザーが自分で読み取れないときと、`kinds` の中にブラウザーの知らない種類があるときだけです
- barcode-detector は、指定しなければ公開のサーバー（jsDelivr）から WebAssembly を取ってきます。自分のサーバーから配るには、依存している `zxing-wasm` のパッケージから `zxing_reader.wasm` をコピーし、そのアドレスを [`prepareZXingModule`](https://github.com/Sec-ant/barcode-detector#preparezxingmodule) に渡します
- `loadDetector` を渡さないと、そうしたブラウザーではコードを読み取れないことを知らせ、カメラの許可は尋ねません

<!-- props: CodeScanner -->

### 読み取ったもの {#what-was-read}

`onScan` には `text` と `kind` が渡ります。**コードは誰でも印刷できます。** 読み取った文字は、知らない人が入力した文字と同じように扱います。自分のアプリの番号の形をしているかを確かめ、アドレスなら開く前に見せてください。

`kinds` には、読み取るはずの種類を書きます。少ないほど速く読め、読み違いも減ります。

| 使う所                   | `kinds`                                                |
| ------------------------ | ------------------------------------------------------ |
| チケット、リンク、支払い | `qr_code`、`aztec`、`pdf417`                           |
| 店の商品                 | `ean_13`、`ean_8`、`upc_a`、`upc_e`                    |
| 荷物と倉庫               | `code_128`、`code_39`、`code_93`、`itf`、`data_matrix` |
| 図書館、血液センター     | `codabar`                                              |

省くと、`qr_code`、`ean_13`、`ean_8`、`upc_a`、`upc_e`、`code_128` を探します。`upc_a` を、0 で始まる `ean_13` として返すブラウザーもあります。

- コードがいくつも映っているときは、真ん中にいちばん近いものを読み取ります
- `codabar`、`code_39`、`itf` は、読み違いを見つける仕組みが弱いか、ありません。そのため、同じ内容を 2 回読めたときに読み取ったことにします
- `continuous` を付けると、カメラは映ったままになります。映り続けているコードは 1 回だけ数え、2 秒間映らなければ、次に映ったときにまた数えます

### ファイルの中のコード {#a-code-in-a-file}

`readCodes` は、チケットのスクリーンショットのような、すでにある画像から読み取ります。返すのは一覧で、コードが無ければ空です。

```tsx file=src/TicketFile.tsx
import { readCodes, type ReadOptions } from '@soroe/ui/react';
import { useState } from 'react';

export default function TicketFile({ loadDetector }: Pick<ReadOptions, 'loadDetector'>) {
  const [said, setSaid] = useState('');
  const read = async (file: File) => {
    try {
      const [code] = await readCodes(file, { kinds: ['qr_code'], loadDetector });
      setSaid(code ? code.text : 'There is no code in this picture.');
    } catch {
      setSaid('This file cannot be read.');
    }
  };
  return (
    <div>
      <input
        type="file"
        accept="image/*"
        aria-label="Picture of the ticket"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) void read(file);
        }}
      />
      <p role="status">{said}</p>
    </div>
  );
}
```

## カメラを使えないとき {#when-there-is-no-camera}

理由と次にすることが、映像の下にアラートで出ます。`onError` には、理由が次のどれかの語で渡ります。`errors` に文を渡すと、その文に変わります。

- `denied`: 使う人か、ブラウザーか端末の設定が断った
- `missing`: 端末にカメラが無い
- `busy`: ほかのアプリが使っているか、カメラが外された
- `unsupported`: ページが `https`（か `localhost`）ではないか、ブラウザーにカメラを使う機能が無い
- `failed`: ほかの理由で始まらなかった
- `noReader`（`CodeScanner` だけ）: ブラウザーがコードを読み取れず、`loadDetector` が無いか、動かなかった

一度断られたブラウザーはもう尋ねないことがあり、そのときは使う人が設定を変える必要があります。ページをほかのサイトに `<iframe>` で埋め込むときは、その `<iframe>` に `allow="camera"` が要ります。

## 自分で作る画面 {#your-own-screen}

`useCamera` は、何も描かない同じ機能です。`attach` を `<video>` の `ref` に渡し、その `<video>` はいつもページに置いておきます。

```tsx file=src/Mirror.tsx
import { Button, useCamera } from '@soroe/ui/react';

export default function Mirror({ onPhoto }: { onPhoto: (picture: Blob) => void }) {
  const { attach, state, error, start, stop, take } = useCamera({ side: 'front' });
  const shoot = async () => {
    const photo = await take({ type: 'image/webp' });
    if (photo) onPhoto(photo.blob);
  };
  return (
    <div>
      <video ref={attach} playsInline muted aria-label="You" />
      {state === 'on' ? (
        <>
          <Button onClick={() => void shoot()}>Take a photo</Button>
          <Button onClick={stop}>Stop</Button>
        </>
      ) : (
        <Button busy={state === 'asking'} onClick={start}>
          Start
        </Button>
      )}
      <p role="alert">{error && 'The camera did not start.'}</p>
    </div>
  );
}
```

ほかに、`flip` と `canFlip`、`setLight` と `light`（ライトが無ければ `undefined`）、映しているカメラの `side`、映像の `size` があります。`source` を渡すと、カメラの代わりに別の映像を使います。テストでキャンバスの絵を映すときや、アプリを動かしている枠のカメラを使うときに渡します。

<!-- translated from: e2592208cc02 -->
