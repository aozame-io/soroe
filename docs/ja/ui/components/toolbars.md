# ツールバー（Toolbars）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

エディターやプレビューの上にあるような、小さい道具の並びです。フォームやページの操作には、[`Stack`](./layout.md#beside-and-below) に入れた
[`Button`](./buttons.md) を使ってください。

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
        <ToolButton icon={<GridIcon />} label="Grid" active={grid} onClick={() => setGrid(!grid)} />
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

- どの道具もアイコンだけなので、`label` が名前とツールチップになります。ショートカットもここに書きます。例: `Zoom in [+]`
- 何かをするだけの道具には `active` を付けません。`active={false}` にすると、読み上げソフトは「オンにできる」と伝えます
- `Tool` は素のボタンです。文字や、自分で描いたものを入れるときに使います

Tab キーは道具ごとに止まります。数が多いと、キーボードで操作する人には長い道のりになります。

<!-- props: ToolButton ToolMenu Tool -->

<!-- translated from: 1c20a1c14b08 -->
