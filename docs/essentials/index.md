# Essentials

These features are built in and on by default. Each can be turned off with `features` in
`soroe.config.ts` (the same keys as Storybook's `features`):

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  features: { measure: false, outline: false },
});
```

| Feature                                         | `features` key       | Where                                                                             |
| ----------------------------------------------- | -------------------- | --------------------------------------------------------------------------------- |
| [Actions](./actions.md)                         | `actions`            | Actions panel                                                                     |
| [Backgrounds](./backgrounds.md)                 | `backgrounds`        | Toolbar                                                                           |
| [Color picker](./color-picker.md)               | `colorPicker`        | Toolbar                                                                           |
| [Controls](./controls.md)                       | `controls`           | Controls panel                                                                    |
| [Highlight](./highlight.md)                     | `highlight`          | API for addons and a11y                                                           |
| Interactions                                    | `interactions`       | Interactions panel ([Interaction tests](../writing-tests/interaction-testing.md)) |
| [Measure & outline](./measure-and-outline.md)   | `measure`, `outline` | Toolbar                                                                           |
| [Toolbars & globals](./toolbars-and-globals.md) | `toolbars`           | Toolbar                                                                           |
| [Viewport](./viewport.md)                       | `viewport`           | Toolbar                                                                           |

[Themes](./themes.md) is part of the essentials in Storybook but a separate package; here it is an
optional addon you list in `addons`, like the other [bundled addons](../addons/index.md#bundled-addons).
