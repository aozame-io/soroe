# RTL

The RTL addon adds a toolbar button that switches stories between left-to-right and right-to-left. It
does what the community addon `storybook-addon-rtl` does, with the same global, and lists under that
name too.

![A page of projects in Arabic, laid out from right to left](../../images/rtl.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/rtl'] });
```

The button sets the `addonRtl` global (`'ltr'` or `'rtl'`), which becomes the `dir` attribute of the
element the story is rendered in. Start right-to-left with `initialGlobals`:

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = { initialGlobals: { addonRtl: 'rtl' } };

export default preview;
```

A story can fix its direction; the button is then disabled on it:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'שמירה' } } satisfies Meta<typeof Button>;
export default meta;

export const RightToLeft: StoryObj<typeof meta> = { globals: { addonRtl: 'rtl' } };
```

With CSF Next, register it in `definePreview` as `addons: [addonRtl()]`, with `addonRtl` imported from
`@soroe/soroe/addons/rtl`.

If your components change with the language too, use the [i18n addon](./i18n.md) instead: its Locale menu
sets `lang` and `dir` on `<html>`.
