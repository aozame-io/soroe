# 图片和视频

## 图片 {#a-picture}

`Image` 是一个 `<img>`：加载时保留自己的空间，无法加载时会说明，还可以放大显示。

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

- `alt` 必须写：没有它，TypeScript 会拒绝这个 `Image`。用几个词说明图片里有什么。只有当图片对旁边的文字没有任何补充时才写 `alt=""`，
  例如标题旁边表达同样意思的插图
- 传入 `ratio`，或文件的 `width` 和 `height`。这样空间会被保留，图片到达时页面不会跳动。
  有 `ratio` 时图片填满方框，边缘被裁掉（`fit="contain"` 显示整张图片）；有 `width` 和 `height` 时图片保持
  自己的形状
- 图片在接近窗口时才加载。给页面顶部的主要图片加上 `eager`，让它不必等待
- `caption` 是图片下方的一行文字。它不能代替 `alt`

## 放大显示 {#showing-it-large}

加上 `zoom` 后，图片成为一个按钮，点击后放大到窗口允许的大小。按 Escape、点击角落的按钮或图片旁边即可关闭，
焦点回到图片上。`zoomSrc` 指定一个更大的文件，只在需要时
加载。

和 [`Dialog`](./overlays.md) 一样，打开和关闭由浏览器完成，所以在服务器输出的页面上也能用。

## 其他格式 {#other-formats}

AVIF、WebP 等较新的格式文件更小，但并不是每个浏览器都能显示每种格式。`sources` 列出同一张图片的其他
格式，最好的排在前面。浏览器使用它能显示的第一个，不加载其他的；都不能显示时使用 `src`，所以请在那里放
JPEG 或 PNG。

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

## 无法加载时 {#when-it-does-not-load}

文件到达之前，方框是灰色的。无法加载时，图标和 `alt` 显示在它的位置。`fallback` 可以在那里放
别的内容：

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

传入 `onRetry` 后，`alt` 下方会出现一个重新加载同一个文件的按钮。换一个 `src` 也会重新尝试。`onLoad` 和 `onError` 会通知应用。

<!-- props: Image -->

## 其他形状 {#other-shapes}

- 带名字的头像或标志：[`Avatar`](./data.md)
- 需要保持形状的视频、地图或框架：[`AspectRatio`](./layout.md#a-box-that-keeps-its-shape)

<!-- translated from: b7fe4dd5671e -->
