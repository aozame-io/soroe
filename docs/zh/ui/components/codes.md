# 二维码和条形码

`QrCode` 和 `Barcode` 把文本变成代码。代码在绘制页面的地方算出（在服务器上也可以），文本不会发送到任何地方。这些组件只生成代码，不用相机扫描代码。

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

- 深色主题下也是白底黑色。很多扫描器找不到深色页面上的浅色代码
- 在旁边也放上链接，供已经在用手机的人和看不到二维码的人使用
- 用 `label` 说明代码的用途。屏幕阅读器会把它作为图片的名称读出
- 屏幕上的宽度不要小于 120 像素，纸上不要小于 2 厘米。文本越短，格子越大，越容易扫描
- 在狭窄的页面上，代码会自动缩小。内容较长时，请按实际大小用手机试一试

<!-- props: QrCode -->

## 在中间放标志 {#a-logo-in-the-middle}

`logo` 在二维码上放一张图片。它大约遮住十六分之一，为了弥补，`level` 会变为最强的 `H`。请使用缩小后仍然清楚的正方形图片，并在印刷之前用几部手机试一试。`qrCodeSvg` 生成的二维码不带标志。

## 条形码 {#barcodes}

```tsx file=src/Product.tsx live
import { Barcode } from '@soroe/ui/react';

export default function Product() {
  return <Barcode value="4901234567894" kind="ean_13" />;
}
```

选哪个 `kind`，取决于由谁来读取。名称与浏览器的 `BarcodeDetector` 相同。

- `code_128`（省略 `kind` 时）：任意 ASCII 文本，用于会员卡、票券、货架上自己编的号码
- `ean_13`（JAN）和 `ean_8`，以及北美的 `upc_a`：商店里的商品。号码由 GS1 分配，请不要自己编造
- `itf`：偶数位数字，用在箱子上。ITF-14 请传入包括校验位在内的全部 14 位
- `codabar`（NW-7）：数字和 `-$:/.+`，用于快递和图书馆。如果内容两端没有 `A` 到 `D` 的字母，会在两端加上 `A`
- `code_39`：数字、大写字母和 `-. $/+%`，用于工厂

这里没有 GS1-128（用于可在商店支付的账单等）：它需要一些标记，而这里的 `code_128` 不会添加。

`barWidth` 是最窄的条的宽度。整数在任何屏幕上都清晰，`2` 的大小便于扫描。代码不会比所在的位置更宽，因此内容较长时请留出足够的空间。

<!-- props: Barcode -->

## 无法生成代码时 {#when-there-is-no-code}

内容为空、太长或不符合 `kind` 时，原因会显示在代码的位置。要换成别的文字，请传入 `errors`。要事先检查，例如用于表单的输入框，请调用 `qrCodeError(value)` 或 `barcodeError(value, kind)`。没有问题时返回 `undefined`，否则返回以下之一：

- `empty`：没有内容
- `characters`：有这个种类不支持的字符
- `length`：位数不符合这个种类
- `checkDigit`：最后一位与其他数字不符，说明其中有一位是错的
- `tooLong`：超出一个代码的容量

## 做成文件 {#as-a-file}

`qrCodeSvg` 和 `barcodeSvg` 以 SVG 文件文本的形式返回同样的代码，用于印刷、邮件或 PDF。它们不需要浏览器；对于上面的函数会给出原因的内容，会抛出错误。`codeImage` 在浏览器中把这样的 SVG 画成 PNG，`saveFile` 把文件交给浏览器保存。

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

QR Code 是株式会社电装波（DENSO WAVE INCORPORATED）的注册商标。

<!-- translated from: a5ce5b67f67b -->
