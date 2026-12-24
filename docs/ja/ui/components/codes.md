# QR コードとバーコード

`QrCode` と `Barcode` は、文字をコードにします。コードはページを描く所（サーバーでも動きます）で計算し、文字をどこにも送りません。この部品はコードを作るだけで、カメラでの読み取りはしません。

```tsx file=src/MenuCode.tsx live
import { Link, QrCode } from '@soroe/ui/react';

export default function MenuCode() {
  return (
    <div>
      <QrCode value="https://example.com/menu" label="Code for the menu" />
      <p>
        <Link href="https://example.com/menu">example.com/menu</Link>
      </p>
    </div>
  );
}
```

- ダークテーマでも白地に黒で描きます。暗いページに明るい色で描いたコードは、読み取れないリーダーが多くあります
- アドレスをリンクでも横に置きます。もうスマートフォンで見ている人と、コードが見えない人のためです
- 何のコードかを `label` に書きます。読み上げソフトが画像の名前として読みます
- 画面では 120 ピクセル、紙では 2 cm より小さくしません。文字が短いほどマスが大きくなり、読み取りやすくなります
- 狭いページでは、コードが自動で小さくなります。長い文字を入れるときは、その大きさのままスマートフォンで試します

<!-- props: QrCode -->

## 真ん中にロゴを置く {#a-logo-in-the-middle}

`logo` でコードの上に画像を置けます。画像はコードの 16 分の 1 ほどを隠すので、その分を補うために `level` はいちばん強い `H` になります。小さくても分かる正方形の画像を渡し、印刷する前に何台かのスマートフォンで試してください。`qrCodeSvg` が作るコードにはロゴが入りません。

## バーコード {#barcodes}

```tsx file=src/Product.tsx live
import { Barcode } from '@soroe/ui/react';

export default function Product() {
  return <Barcode value="4901234567894" kind="ean_13" />;
}
```

`kind` は、読み取る相手に合わせて選びます。名前はブラウザーの `BarcodeDetector` と同じです。

- `code_128`（`kind` を省いたとき）: ASCII の文字なら何でも入ります。会員証、チケット、棚など、自分で決めた番号に使います
- `ean_13`（JAN）と `ean_8`、北米の `upc_a`: 店で売る商品に使います。番号は GS1 が割り当てるので、自分で作らないでください
- `itf`: 偶数桁の数字。段ボール箱に使います。ITF-14 にするときは、チェックデジットも含めた 14 桁を渡します
- `codabar`（NW-7）: 数字と `-$:/.+`。宅配便の伝票や図書館で使います。両端に `A` から `D` の文字が無ければ、両端に `A` を付けます
- `code_39`: 数字、英大文字、`-. $/+%`。工場で使います

コンビニで払う請求書などに使う GS1-128 は作れません。GS1-128 に要る印を、この部品の `code_128` は付けないためです。

`barWidth` はいちばん細いバーの幅です。整数にするとどの画面でもくっきり描け、`2` ならスキャナーで読みやすくなります。コードは置いた場所より広くならないので、長い値には広い場所を用意します。

<!-- props: Barcode -->

## コードを作れないとき {#when-there-is-no-code}

値が空のとき、長すぎるとき、`kind` に合わないときは、コードの代わりに理由が出ます。ほかの文にするには `errors` に渡します。フォームの欄などで先に確かめるには、`qrCodeError(value)` か `barcodeError(value, kind)` を呼びます。問題がなければ `undefined`、あれば次のどれかの語を返します。

- `empty`: 値が無い
- `characters`: その種類で使えない文字がある
- `length`: 桁数がその種類に合わない
- `checkDigit`: 最後の数字がほかの数字と合わない。どれかの数字が間違っている
- `tooLong`: 1 つのコードに入る量を超えている

## ファイルにする {#as-a-file}

`qrCodeSvg` と `barcodeSvg` は、同じコードを SVG ファイルの文字列で返します。印刷、メール、PDF に使います。ブラウザーが無くても動き、上の関数が理由を返す値ではエラーを投げます。`codeImage` はその SVG をブラウザーで PNG にし、`saveFile` はファイルをブラウザーに渡して保存します。

```tsx file=src/SaveCode.tsx live
import { Button, codeImage, CopyButton, qrCodeSvg, saveFile } from '@soroe/ui/react';

export default function SaveCode({ value = 'https://example.com/menu' }: { value?: string }) {
  const png = () => codeImage(qrCodeSvg(value), 1024);
  return (
    <div>
      <CopyButton label="Copy the code" image={png} />{' '}
      <Button onClick={async () => saveFile(await png(), 'menu.png')}>Save as PNG</Button>
    </div>
  );
}
```

QR コードは株式会社デンソーウェーブの登録商標です。

<!-- translated from: a5ce5b67f67b -->
