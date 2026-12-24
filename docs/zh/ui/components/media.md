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

## 多张图片 {#many-pictures}

`Gallery` 把图片排成网格，能放下几列就排几列。点击后放大显示一张，之后可以用
按钮、左右方向键或手指切换到其他图片。按 Escape、点击角落的按钮或图片旁边即可关闭。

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

- 每张图片都要有自己的 `alt`。`caption` 会在大图下方加一行文字
- `thumb` 指定网格中使用的较小文件。这样大文件只在需要时才加载
- `column` 设定网格中图片的最小宽度，`ratio` 设定形状

<!-- props: Gallery -->

## 幻灯片 {#slides}

`Carousel` 并排显示幻灯片，滚动着一张张看。用手指或滚轮可以移动，按钮和圆点也可以；
这一行获得焦点时，方向键也可以。没有任何操作必须靠滑动才能完成。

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

- 用于少量同类的内容，一次看一个就够的时候。每个人都必须看到的内容不要放在
  第二张：很多人不会看到那里
- `perView` 让几张并排显示。在窄的地方请给更少
- 加上 `autoplay` 后，每隔这么多秒自动前进一张。其中的第一个按钮可以停止它；指针或
  焦点在其中时它会等待；对在设备上要求减少动效的人，它不会自动开始。除非幻灯片只是
  装饰，否则不要加

<!-- props: Carousel -->

## 持续播放的小窗口 {#a-small-window-that-keeps-playing}

使用者继续向下滚动或打开其他页面时，`MiniWindowHost` 让视频、播放器或通话在角落里继续。它在 `UiProvider` 之内把所有页面包起来，
只用一次。用 `useMiniWindow().show()` 交给它要播放的内容，用 `MiniWindowSlot` 标出该内容在页面中的位置。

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

- 位置有一半在屏幕上时，内容就在那里。滚动离开，或到了没有该位置的页面，它就在角落里
- 在角落里时，它带有一个栏，上面有 `title` 和按钮：放回原处、移到另一个角、变大或变小、关闭。这个栏也可以拖动；没有只能靠拖动完成的操作
- 内容由 `MiniWindowHost` 只绘制一次，也不会在文档中被移动。所以视频不会从头开始，在其中输入的文字也会保留
- 用另一个 `name` 调用 `show()`，就换成那个内容。用同一个 `name`，只是更新内容
- “放回原处”会滚动到该位置。位置所在的页面没有打开时，它调用 `onReturn`：在那里前往该页面。两者都没有时，不显示这个按钮
- 关闭会移除内容并调用 `onClose`。位置上会再次显示它自己的子元素：例如开始播放的按钮
- 内容在文档中位于页面之后。位置里有一个只在获得键盘焦点时才可见的按钮，按下后焦点移到内容上

在浏览器能自己让一个框保持在另一个框之上的情况下（CSS anchor positioning：Chrome 125、Firefox 147、Safari 26），内容不靠脚本就跟随
它的位置，在页面中可滚动的部分里也一样。在较旧的浏览器中由脚本移动它，快速滚动时可能稍有滞后。

<!-- props: MiniWindowHost -->

<!-- props: MiniWindowSlot -->

## 其他形状 {#other-shapes}

- 带名字的头像或标志：[`Avatar`](./data.md)
- 需要保持形状的视频、地图或框架：[`AspectRatio`](./layout.md#a-box-that-keeps-its-shape)

<!-- translated from: e92e813c5a16 -->
