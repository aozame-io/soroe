# Backgrounds

The backgrounds tool in the toolbar changes the color behind the story, and draws a grid to check
alignment. On a docs page it is behind each story. The settings follow Storybook 9's shape.

![A story with the grid on and the Background color menu open, listing Paper, Mint and Night](../images/backgrounds.webp)

This is only a color. For components with a dark mode, use [themes](./themes.md) or the
[dark mode addon](../addons/bundled/dark-mode.md). Without `options`
of yours, the menu has a light and a dark gray.

## Options

List the colors in `parameters.backgrounds.options`, keyed by an id:

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#1b1d24' },
        brand: { name: 'Brand', value: '#eef0ff' },
      },
      grid: { cellSize: 20 },
    },
  },
  // Which option is selected when the catalog opens
  initialGlobals: { backgrounds: { value: 'light' } },
};

export default preview;
```

The selected background is the `backgrounds` global: `{ value: '<id>', grid: boolean }`. It is kept
in the URL (`globals=backgrounds.value:dark`).

## Per story

Pin a background for a story with `globals`. The tool shows it as locked:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnDark: Story = {
  globals: { backgrounds: { value: 'dark', grid: true } },
};

export const NoBackgroundTool: Story = {
  parameters: { backgrounds: { disable: true } },
};
```

| Parameter                             | Meaning                                                                                               |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `backgrounds.options`                 | `{ [id]: { name, value } }`                                                                           |
| `backgrounds.grid.cellSize`           | Grid cell size in pixels (default 20)                                                                 |
| `backgrounds.grid.cellAmount`         | Every how many lines one is stronger (default 5)                                                      |
| `backgrounds.grid.opacity`            | Opacity of the lines (default 0.5)                                                                    |
| `backgrounds.grid.offsetX`, `offsetY` | Where the grid starts, in pixels (default 16 with the `padded` layout, 20 on docs pages, otherwise 0) |
| `backgrounds.grid.disable`            | Remove the grid toggle                                                                                |
| `backgrounds.disable`                 | Remove the tool for these stories                                                                     |
