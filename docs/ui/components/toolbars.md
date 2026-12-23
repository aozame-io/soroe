# Toolbars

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

- Every tool only has an icon, so its `label` is its name and its tooltip. Put the shortcut there, too: `Zoom in [+]`
- Leave `pressed` out for a tool that only does something. With `pressed={false}`, a screen reader says that it can be turned on
- `ToolMenu` turns several things on and off. A `MenuField` among its children puts a field, such as a `Select`, below the checkboxes
- `Tool` is the plain button, for one with text or with something of your own in it

The Tab key goes to each tool. A bar with many of them makes a long way for people who use the keyboard.

<!-- props: ToolButton ToolMenu MenuField Tool -->

## One value in a bar

`ToolSelect` is a tool that shows the chosen value and opens the list of values. `ToolMenu` turns several things on and off.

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

- With `labelled`, the label stands before the value: `Zoom: 100%`. Without it, only the value shows
- With `iconOnly`, only the icon given as `prefix` shows. The value is still in the name and the tooltip

<!-- props: ToolSelect -->
