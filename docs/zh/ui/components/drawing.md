# 在照片和页面上绘制

放进 `DrawArea` 的内容，都可以在上面画线和写字：损坏部位的照片、PDF 页面、图纸、草稿等。工具有画笔、直线、箭头、矩形、椭圆、文字和橡皮擦，并支持撤销和重做。

如果需要带作者和回复的评论，请使用 [`CommentArea`](./comments.md)。如果之后还要移动和连接图形，请使用[图表编辑器](../diagram.md)。

## 可以绘制的照片 {#a-photo-to-draw-on}

```tsx file=src/Repair.tsx live=420
import { DrawArea, type DrawShape } from '@soroe/ui/react';
import { useState } from 'react';

const PHOTO =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="600" height="300"%3E%3Crect width="600" height="300" fill="%23bcd7f5"/%3E%3Cpath d="M0 220 Q200 90 380 190 T600 150 V300 H0Z" fill="%236fb38f"/%3E%3C/svg%3E';

export default function Repair() {
  const [notes, setNotes] = useState<readonly DrawShape[]>([]);
  return (
    <DrawArea label="Photo of the hill" value={notes} onChange={setNotes} defaultTool="pen">
      <img src={PHOTO} alt="A hill" />
    </DrawArea>
  );
}
```

绘图是普通数据：保存为 JSON，再作为 `value` 传回即可。位置以被绘制内容宽度的千分之一为单位，因此在任何大小下都能对应。不传 `value` 时，由组件自己保存绘图。

- 用手指绘制时，两根手指可以滚动页面。使用过手写笔之后，手碰到屏幕不会画出线条
- 按住 Shift 时，直线和箭头以 45° 为一档改变方向，矩形和椭圆的宽高相等
- 焦点在工具栏或绘图上时，按 <kbd>Ctrl</kbd> 或 <kbd>⌘</kbd> 加 <kbd>Z</kbd> 可以撤销
- 使用键盘时，方向键移动标记，按 <kbd>Enter</kbd> 开始绘制，再按一次结束，按 <kbd>Esc</kbd> 放下工具

开始时没有选中任何工具，因此用一根手指仍可在照片上滚动页面。可以用 `defaultTool` 更改。

<!-- props: DrawArea -->

## 只供查看 {#only-to-look-at}

加上 `readOnly` 后没有工具栏，绘图下面的链接和按钮可以使用。

```tsx nocheck
<DrawArea label="Photo of the hill" value={report.notes} readOnly>
  <img src={report.photo} alt="A hill" />
</DrawArea>
```

## 变成图片 {#as-a-picture}

`drawingSvg` 把绘图变成 SVG。例如，可以在 canvas 中把它叠到照片上：

```ts nocheck
import { drawingSvg } from '@soroe/ui/react';

const svg = drawingSvg(notes, { width: photo.naturalWidth, height: photo.naturalHeight });
const drawing = new Image();
drawing.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
await drawing.decode();
context.drawImage(photo, 0, 0);
context.drawImage(drawing, 0, 0);
```

## 不使用框架 {#without-a-framework}

`@soroe/ui/draw` 提供相同的功能，但不含组件、工具栏和框架。被绘制的元素需要 `position: relative`。

```ts nocheck
import { drawOnArea } from '@soroe/ui/draw';

const board = drawOnArea(photoBox, {
  name: () => 'Photo of the hill',
  label: () => 'Text',
  changed: (shapes) => localStorage.setItem('notes', JSON.stringify(shapes)),
  can: ({ undo }) => undoButton.toggleAttribute('disabled', !undo),
});
board.load(JSON.parse(localStorage.getItem('notes') ?? '[]'));
board.take({ tool: 'pen', color: '#e5232e', width: 4 });
board.act('undo');
board.stop();
```

`drawOnPage` 用于在共享屏幕展示时，在整个页面上绘制。图形跟随绘制时位于其下方的元素，关闭页面后消失。Soroe 的[绘图插件](../../addons/bundled/draw.md)使用的就是它。

## 不支持的功能 {#what-it-does-not-do}

- 绘制后移动或修改图形。请擦除或撤销
- 只擦除图形的一部分。橡皮擦会擦除整个图形
- 对于换行随宽度改变的文字，绘图不会继续与文字对应。它适合宽高比不变的内容
- 多台设备同时绘制

<!-- translated from: 23a189d9a625 -->
