# 裁剪和头像 {#cropping-and-profile-pictures}

`AvatarUpload` 用来设置个人或团队的图片，从选择文件到保存都包含在内。`ImageCrop` 和 `useImageCrop` 是它里面的裁剪框，可用于其他任何需要裁成固定形状的图片：封面、横幅、商品照片。

## 头像 {#a-profile-picture}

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

- 图片有四种来源：按钮打开设备上的文件；把文件拖到图片上；焦点在组件内时粘贴图片；加上 `camera` 后拍一张照片。`accept` 和 `maxFileSize` 只针对文件：在这里拍的照片不会被拒绝
- 随后对话框打开，图片显示在圆形框的后面。用户移动、放大、旋转图片，然后按“保存”
- `onSave` 以 `Blob` 接收结果：边长为 `size` 像素的正方形（不传时为 512），格式是 `type` 中浏览器能写出的第一个（WebP，其次是 JPEG）。发送到哪里由你的代码决定：`fetch`、签名地址、表单都可以
- `onSave` 的 Promise 结束之前，按钮显示等待状态，对话框不能关闭。被拒绝时，对话框保持打开，图片保持调整后的样子，并说明没有保存成功，按“保存”可以重试。`onRemove` 的等待和失败方式相同
- 保存后新图片立即显示。服务器上有了它的地址后，把地址传给 `src`
- `square` 用于团队、项目或公司。圆角保持不变

### 离开浏览器的内容 {#what-leaves-the-browser}

只有 `onSave` 收到的小图片。所选的文件在浏览器中读取和裁剪，不会发送到任何地方。

- 新文件是逐个像素画出来的，所以旧文件的其他内容都不在其中：没有照片携带的拍摄地点和时间，也没有相机的名称
- 手机横着保存的照片会先转正
- 大照片在显示之前会缩小（长边缩到 4,096 像素），这样手机不会耗尽内存。因此很少需要 `maxFileSize`
- 浏览器打不开的格式（例如 Safari 以外的 HEIC），会在对话框中说出格式的名称。Soroe UI 不做转换。传入 `decode` 后，应用可以在浏览器中转换，参见[浏览器不认识的图片](#pictures-the-browser-does-not-know)。不传时，请用户选择另一个文件
- SVG 作为图片绘制，输出的是像素。其中的脚本不会运行

在服务器上也要检查。到达服务器的可能是客户端发送的任何内容：测量大小，从字节读取格式，如果要给其他人看，就把文件重新写一遍。

<!-- props: AvatarUpload -->

## 裁剪任意图片 {#cutting-any-picture}

`useImageCrop` 读取文件，并保存用户的调整。`ImageCrop` 把它和按钮、滑块一起画出来。`controls.toBlob()` 写出框内的部分。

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

- 第一个参数是 `File`、`Blob` 或地址。其他网站的地址必须带有 CORS 响应头，否则浏览器不允许页面读取它的像素
- `ratio` 是框的形状，即宽除以高。给 `ImageCrop` 传入 `ratios` 后，用户可以在几种形状中选择
- `round` 显示 `Avatar` 会显示的圆形范围。文件仍是正方形，以后还可以用别的形状显示
- `state.status` 是 `'empty'`、`'loading'`、`'ready'` 或 `'failed'`。为 `'failed'` 时，`state.error.kind` 说明原因：带有 `format` 的 `'unsupported'`，或者 `'unreadable'`。`ImageCrop` 把两者都显示在框内，对于地址还会显示“重试”
- `toBlob` 接受以像素为单位的 `width`（不传时写出框内的全部像素）、`type`、0 到 1 的 `quality`，以及 `background`，即 JPEG 背后的颜色，因为 JPEG 没有透明像素

### 浏览器不认识的图片 {#pictures-the-browser-does-not-know}

iPhone 的照片常常是 HEIC，而大多数浏览器打不开它。`AvatarUpload` 的 `decode` 和 `useImageCrop` 选项中的 `decode`，与 [`Image`](./media.md#formats-the-browser-does-not-know) 上的是同一个函数：它拿到文件的地址，返回浏览器能显示的图片的地址，或者 PNG、JPEG、WebP 的 `Blob`。下面的例子使用 [heic-to](https://github.com/hoppergee/heic-to)（LGPL-3.0，3 MB，HEVC 还有专利条款）：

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

- 只在浏览器显示失败之后才会调用，每个文件调用一次，`retry()` 时再调用一次。完成之前一直是加载中的状态
- 函数抛出错误，或者返回的内容浏览器也无法显示时，对话框中的提示与没有 `decode` 时相同
- 在 `accept` 中写上扩展名，用户就能选择系统不认识为图片的文件

### 移动、缩放和旋转 {#moving-zooming-and-turning}

| 使用       | 移动           | 放大和缩小       | 旋转                             |
| ---------- | -------------- | ---------------- | -------------------------------- |
| 手指或鼠标 | 拖动           | 两根手指，或滚轮 | 两根手指                         |
| 按钮和滑块 | 四个箭头       | `+`、`−` 和滑块  | 每次旋转 90 度的按钮和“校正倾斜” |
| 键盘       | 在那里按方向键 | 在那里按方向键   | 在“校正倾斜”上按方向键           |

- 每个手势都有一个作用相同的按钮，供使用键盘、开关或只用一根手指的人使用。没有任何操作必须拖动
- 框内只会显示图片。无论怎样移动或旋转，图片都会被推回到盖住整个框的位置，所以不会保存出空白的角
- 两根手指或滚轮以它们所在的位置为中心放大：手指下面的内容仍在手指下面
- 两根手指转动超过 10 度之后，图片才会旋转，这样捏合时不会不小心让它倾斜
- “左右翻转”把它镜像，“撤销”退回一步，“重置”回到开始时的样子
- 屏幕阅读器会读出一次改变的结果：图片有多大，旋转了多少

### 自己的按钮 {#your-own-buttons}

`ImageCrop` 只是其中一种画法。它做的一切都在 `controls` 里：以框的宽度为单位的 `moveBy(x, y)`、`zoomBy(times)`、`zoomTo(zoom)`、每次旋转 90 度的 `turn(1)` 和 `turn(-1)`、`tiltTo(degrees)`、`flip()`、`setRatio(ratio)`、`undo()`、`reset()` 和 `retry()`。`state.crop` 是当前的调整：`x` 和 `y` 表示位于框中央的图片上的点，取 0 到 1；`zoom` 在显示尽可能多的内容时为 1；`rotation` 以度为单位。`state.tilt` 是其中由 `tiltTo` 设置的部分，取 -45 到 45，可用作自制滑块的值。保存 `state.crop`，并作为 `start` 传回，就可以以后继续。

<!-- props: ImageCrop -->

<!-- translated from: ca96e231870e -->
