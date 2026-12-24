# 相机

`PhotoCamera` 用来拍照，`CodeScanner` 用来读取二维码和条形码。两者都在浏览器中运行，照片和读到的文字只交给应用，不会发送到任何地方。

## 拍照 {#take-a-photo}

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

- 第一次使用时，浏览器会在按下按钮之后询问是否允许使用相机。加上 `autoStart` 后，组件一出现在页面上就会询问：请用在按下按钮后打开的对话框中
- 用户先查看照片，再决定使用还是重新拍摄。加上 `continuous` 后，每张照片会立即交给 `onPhoto`，相机保持打开
- 默认先使用后置相机。`side="front"` 会从对着用户的前置相机开始，画面像镜子一样左右相反。照片本身不会左右相反，这样其中的文字可以阅读
- 补光灯按钮和切换相机的按钮只在设备支持时显示
- 用户关闭相机、使用照片，或组件离开页面时，相机会关闭
- 请始终留有别的办法，例如上面的文件输入框：有人会拒绝，有些电脑也没有相机

<!-- props: PhotoCamera -->

`Photo` 包含 `blob` 以及它的 `width` 和 `height`。它是从视频中取出的一帧，相机支持时为 1,920 × 1,080 像素，不包含拍摄地点。如果需要手机相机的全部像素，请使用 `<input type="file" accept="image/*" capture="environment">`，它会打开手机的相机应用。

人物头像请用 [`AvatarUpload`](./cropping.md)，它自带相机，还可以裁剪照片。

## 读取码 {#read-a-code}

只有一部分浏览器自己能读取码：Android 上的 Chrome，以及 Mac 上的 Chrome 和 Edge。Windows 上的 Chrome 和 Edge、Firefox，以及 iPhone 上的所有浏览器都不能。对于这些浏览器，请加载一个读取库。下面的例子使用 [barcode-detector](https://github.com/Sec-ant/barcode-detector)（MIT），它带有约 1 MB 的 WebAssembly：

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

- 只有在浏览器自己不能读取，或不认识 `kinds` 中的某一种时，才会调用 `loadDetector`
- 如果不指定，barcode-detector 会从公共服务器（jsDelivr）获取 WebAssembly。要从自己的服务器提供，请从它依赖的 `zxing-wasm` 包中复制 `zxing_reader.wasm`，并把地址交给 [`prepareZXingModule`](https://github.com/Sec-ant/barcode-detector#preparezxingmodule)
- 不传 `loadDetector` 时，这些浏览器会提示无法读取码，也不会询问相机

<!-- props: CodeScanner -->

### 读到的内容 {#what-was-read}

`onScan` 会收到 `text` 和 `kind`。**任何人都可以打印一个码**，所以请像对待陌生人输入的文字一样对待它：检查它是否符合你的编号格式，如果是网址，打开之前先显示出来。

在 `kinds` 中写明预期的种类。种类越少，读取越快，出错也越少：

| 用在哪里         | `kinds`                                                |
| ---------------- | ------------------------------------------------------ |
| 门票、链接、支付 | `qr_code`、`aztec`、`pdf417`                           |
| 商店里的商品     | `ean_13`、`ean_8`、`upc_a`、`upc_e`                    |
| 包裹和仓库       | `code_128`、`code_39`、`code_93`、`itf`、`data_matrix` |
| 图书馆、血库     | `codabar`                                              |

省略时会查找 `qr_code`、`ean_13`、`ean_8`、`upc_a`、`upc_e` 和 `code_128`。有些浏览器会把 `upc_a` 当作以 0 开头的 `ean_13`。

- 画面中有多个码时，以最靠近中间的为准
- `codabar`、`code_39` 和 `itf` 的校验较弱或没有校验，所以要两次读到相同内容才算数
- 加上 `continuous` 后，相机保持打开。一直在画面中的码只算一次，离开画面 2 秒后再出现才会再算一次

### 文件中的码 {#a-code-in-a-file}

`readCodes` 从已有的图片中读取，例如门票的截图。它返回一个列表，图片中没有码时为空。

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

## 没有相机时 {#when-there-is-no-camera}

原因和接下来该做什么会作为警告显示在画面下方。`onError` 会收到下面的一个词，`errors` 可以换成别的文字：

- `denied`：用户，或浏览器、设备的设置拒绝了
- `missing`：设备没有相机
- `busy`：其他应用正在使用，或相机被拔下
- `unsupported`：页面不在 `https`（或 `localhost`）上，或浏览器不提供相机
- `failed`：因其他原因未能启动
- `noReader`，仅 `CodeScanner`：浏览器不能读取码，而且没有传 `loadDetector` 或它没有起作用

被拒绝过的浏览器可能不会再次询问，这时用户需要更改设置。当别的网站用 `<iframe>` 显示你的页面时，这个 `<iframe>` 需要 `allow="camera"`。

## 自己的界面 {#your-own-screen}

`useCamera` 是同样的功能，但不绘制任何内容。把 `attach` 作为 `ref` 交给 `<video>`，并让这个 `<video>` 一直留在页面上。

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

此外还有 `flip` 和 `canFlip`、`setLight` 和 `light`（没有补光灯时为 `undefined`）、当前相机的 `side`，以及画面的 `size`。`source` 可以用别的画面代替相机：测试中画布上的图画，或应用所在外壳提供的相机。

<!-- translated from: e2592208cc02 -->
