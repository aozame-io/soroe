# 字体 {#fonts}

`FontViewer` 用来查看字体文件的内容：以多种字号显示可以改写的示例文字，列出字体包含的全部字符，并显示字体自带的信息，例如许可证。

```tsx file=src/OurFont.tsx
import { FontViewer } from '@soroe/ui/react';

export default function OurFont() {
  return <FontViewer src="/fonts/our-font.woff" />;
}
```

- `src` 是地址，或者文件的字节：`Blob`（例如从 [`FileField`](./text-fields.md#files) 选择的 `File`）、`ArrayBuffer` 或 `Uint8Array`
- 支持 TrueType（`.ttf`）、OpenType（`.otf`）、WOFF 和 WOFF2，不支持把多个字体放在一起的文件（`.ttc`）
- 位于其他源的文件需要允许你的页面读取它的 CORS 标头
- 字体只在查看器里使用。页面的其他部分不受影响，查看器消失时字体也会从页面移除
- 用 `className` 设定高度后，放不下的部分在查看器内滚动

## 示例 {#the-sample}

如果字体包含所需的全部字符，开始时显示应用语言的一句话。只有符号的字体会显示它自己的前几十个字符。用 `sample` 可以换成别的文字，读者也可以改写。

字体中没有的字符由浏览器用其他字体绘制。查看器会在文字下方列出这些字符，以免有人误以为它们属于这个字体。

可变字体的每个轴（例如字重）都有一个滑块，已命名的样式可以从列表中选择。

## 字符 {#the-characters}

字符按文字种类列出，每页 240 个。按下一个字符会放大显示它，并给出它在 Unicode、HTML 和 CSS 中的写法，以及复制按钮。搜索框可以输入字符本身或它的编码：`é`、`U+00E9`。

整个字符列表只占 Tab 键的一站。用方向键移到相邻的字符，用 Home 和 End 移到一行的两端。

## Chrome 中的 WOFF2 {#woff2-in-chrome}

任何浏览器都能绘制 WOFF2，所以示例始终可用。要列出字符、轴和详细信息，查看器必须自己解压文件。有些浏览器向页面提供 Brotli 解压，查看器会直接使用。Chrome 159 不提供，因此在字符和详细信息的位置会显示一条说明。

传入 `unpack` 后，所有浏览器都能显示这些内容。任何能解压 Brotli 的包都可以。例如 `brotli-dec-wasm` 大约 200 kB，像下面这样在函数里导入，打开 WOFF2 之前不会加载：

```js nocheck
const unpack = async (packed) => {
  const { default: brotli } = await import('brotli-dec-wasm');
  return (await brotli).decompress(packed);
};
```

## 来自他人的字体 {#fonts-from-other-people}

浏览器在使用字体之前会检查它，并拒绝已损坏的字体。查看器从文件读取名称和字符时也会自行检查：没有意义的字节视为不存在。名称只作为文字显示，许可证的地址只有以 `http://` 或 `https://` 开头时才会变成链接。

`onError` 说明字体无法显示的原因：`missing`、`network` 或 `invalid`。

## 评论 {#comments}

传入 `comments` 后，可以对单个字符或整个字体发表评论：

```tsx file=src/CommentedFont.tsx
import { FontViewer, type CommentThread, type FontPlace } from '@soroe/ui/react';
import { useState } from 'react';

export default function CommentedFont() {
  const [threads, setThreads] = useState<CommentThread<FontPlace>[]>([]);
  const onAdd = (words: string, place: FontPlace) => {
    const id = crypto.randomUUID();
    setThreads([
      ...threads,
      { id, place, entries: [{ id, name: 'You', mine: true, text: words }] },
    ]);
  };
  return <FontViewer src="/fonts/our-font.woff" comments={{ threads, onAdd }} />;
}
```

- 选择一个字符，再按它下方的“评论”。显示字符时，评论列表中的加号作用相同；在示例和详细信息中，加号用于评论整个字体
- `FontPlace` 包含 `character`，例如 `{ character: 'Q' }`；整个字体为 `{}`
- 有未解决评论的字符，角上有标记。在列表中选择评论会转到对应的字符
- 新字体中不再有该字符时，评论仍留在列表中，并会说明这一点
- 传入 `comments` 后，查看器高 560 px，可以用 `className` 指定其他高度

`comments` 的其他内容见[评论](./comments.md#what-the-app-gives)。

## 在文件预览中 {#in-a-file-preview}

`fontFiles` 可以在 [`FilePreview`](./files.md#with-viewers) 中打开最大 50 MB 的字体：`viewers={[fontFiles]}`。

## 不包括的功能 {#what-it-does-not-do}

没有对应字符的字形（例如连字和小型大写字母）不会出现在列表中，也没有切换字体特性的开关。特性的名称列在详细信息里。

<!-- props: FontViewer -->

<!-- translated from: 80812591a334 -->
