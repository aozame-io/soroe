# 工具栏（Toolbars）

用于一排小工具，如编辑器或预览上方的工具栏。表单或页面的操作请使用放在 [`Stack`](./layout.md#beside-and-below) 中的 [`Button`](./buttons.md)。

```tsx file=src/PictureTools.tsx live=220
import { EyeIcon, GridIcon, ZoomInIcon, ZoomOutIcon } from '@soroe/icons/react';
import { Stack, ToolButton, ToolMenu, ToolSeparator } from '@soroe/ui/react';
import { useState } from 'react';

export default function PictureTools() {
  const [zoom, setZoom] = useState(100);
  const [grid, setGrid] = useState(false);
  const [layers, setLayers] = useState(['photo']);
  const layer = (id: string, title: string) => ({ id, title, checked: layers.includes(id) });
  return (
    <Stack>
      <Stack row gap="s" role="group" aria-label="Picture tools">
        <ToolButton icon={<ZoomOutIcon />} label="Zoom out" onClick={() => setZoom(zoom - 10)} />
        <ToolButton icon={<ZoomInIcon />} label="Zoom in" onClick={() => setZoom(zoom + 10)} />
        <ToolSeparator />
        <ToolButton
          icon={<GridIcon />}
          label="Grid"
          pressed={grid}
          onClick={() => setGrid(!grid)}
        />
        <ToolMenu
          icon={<EyeIcon />}
          label="Layers"
          items={[layer('photo', 'Photo'), layer('text', 'Text')]}
          onToggle={(id, on) =>
            setLayers((all) => (on ? [...all, id] : all.filter((other) => other !== id)))
          }
        />
      </Stack>
      <span>
        {zoom}%, grid {grid ? 'on' : 'off'}
      </span>
    </Stack>
  );
}
```

- 每个工具都只有图标，所以 `label` 就是它的名称和工具提示。快捷键也写在这里：`Zoom in [+]`
- 只执行操作的工具不要写 `pressed`。写了 `pressed={false}`，屏幕阅读器会说它可以打开
- `ToolMenu` 可以开关多项。在它的子元素中放 `MenuField`，就能在复选框下方放 `Select` 等输入框
- `Tool` 是普通按钮，用于带文字或自定义内容的工具

Tab 键会停在每个工具上。工具很多时，对使用键盘的人来说路程会很长。

<!-- props: ToolButton ToolMenu MenuField Tool -->

## 在工具栏中选一个值 {#one-value-in-a-bar}

`ToolSelect` 是显示已选值并打开值列表的工具。要开关多项，请用 `ToolMenu`。

```tsx file=src/ZoomTool.tsx live=220
import { ToolSelect } from '@soroe/ui/react';
import { useState } from 'react';

const SIZES = [
  { value: '50', title: '50%' },
  { value: '100', title: '100%' },
  { value: '200', title: '200%' },
];

export default function ZoomTool() {
  const [zoom, setZoom] = useState('100');
  return <ToolSelect label="Zoom" items={SIZES} value={zoom} onChange={setZoom} labelled />;
}
```

- 加上 `labelled` 后，标签显示在值之前：`Zoom: 100%`。不加时只显示值
- 加上 `iconOnly` 后，只显示作为 `prefix` 传入的图标。值仍在名称和提示中

<!-- props: ToolSelect -->

<!-- translated from: a6e76dbf9472 -->
