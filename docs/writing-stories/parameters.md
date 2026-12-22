# Parameters

Parameters are static, named settings attached to a story. Unlike args they are not shown in Controls
and do not change at runtime. Built-in features and addons read them: `layout` positions the story,
`backgrounds` lists background colors, `a11y` configures accessibility checks, `msw` holds request
handlers, and so on.

## Story, meta and project parameters

Parameters are set at three levels and merged **deeply**: nested objects are combined key by key, and
the more specific level wins. Arrays are replaced, not concatenated.

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#1b1d24' },
      },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  // Adds a background option for this file; light and dark from the preview remain
  parameters: { backgrounds: { options: { brand: { name: 'Brand', value: '#eef0ff' } } } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FullWidth: Story = {
  // Only this story fills the canvas
  parameters: { layout: 'fullscreen' },
};
```

## Reading parameters

Decorators, loaders, render and play functions receive the merged parameters in their context
(`context.parameters`). Addons read them with `useParameter` (see
[Addons API](../addons/addons-api.md)).

## Built-in parameters

| Parameter     | Used by                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout`      | `'padded'` (default), `'centered'` or `'fullscreen'` ([Story layout](../configure/story-layout.md))                                          |
| `actions`     | `argTypesRegex` ([Actions](../essentials/actions.md))                                                                                        |
| `backgrounds` | `options`, `grid`, `disable` ([Backgrounds](../essentials/backgrounds.md))                                                                   |
| `viewport`    | `options`, `disable` ([Viewport](../essentials/viewport.md))                                                                                 |
| `a11y`        | `test`, `rules`, `disable` ([Accessibility tests](../writing-tests/accessibility-testing.md))                                                |
| `docs`        | `description`, `source`, `canvas`, `story`, `codePanel`, `theme`, `disable` ([Writing docs](../writing-docs/index.md))                       |
| `test`        | `mockReset`, `clearMocks`, `restoreMocks`, `dangerouslyIgnoreUnhandledErrors` ([Interaction tests](../writing-tests/interaction-testing.md)) |
| `visual`      | `modes`, `viewports`, `mask`, `threshold`... ([Visual tests](../writing-tests/visual-testing.md))                                            |
| `highlight`   | `disable` ([Highlight](../essentials/highlight.md))                                                                                          |

Addons add their own, such as `msw`, `i18n`, `pseudo`, `themes`, `design` and the framework parameters
(`nextjs`, `nuxt`, `sveltekit`). The [parameters reference](../api/parameters.md) lists them all.
