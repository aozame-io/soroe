# Toolbars

_Added after 0.0.3 ([what's new](../../whats-new.md))._

For a bar of small tools, such as the one over an editor or a preview. For the actions of a form or a page, use
[`Button`](./buttons.md)s in a [`Stack`](./layout.md#beside-and-below).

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

- Every tool only has an icon, so its `label` is its name and its tooltip. Put the shortcut there, too: `Zoom in [+]`
- Leave `active` out for a tool that only does something. With `active={false}`, a screen reader says that it can be turned on
- `Tool` is the plain button, for one with text or with something of your own in it

The Tab key goes to each tool. A bar with many of them makes a long way for people who use the keyboard.

<!-- props: ToolButton ToolMenu Tool -->
