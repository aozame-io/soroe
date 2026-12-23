# Accessibility tests

Every story is checked with [axe-core](https://github.com/dequelabs/axe-core) after it renders (and
after its play function, so the checked state is the final one). Violations appear in the
**Accessibility** panel, with the affected elements and a link to the rule's explanation.

![The Accessibility panel reports that a text field has no label](../images/accessibility.png)

The checks come with the a11y addon, `@soroe/addon-a11y`, as they do with Storybook's a11y addon:

```sh
bun add -d @soroe/addon-a11y
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-a11y'],
});
```

Without the addon there is no Accessibility panel or vision simulator, and `parameters.a11y` is
ignored. A main.ts copied from Storybook that lists `@storybook/addon-a11y` uses this addon when it is
installed (and warns when it is not). axe-core is loaded only when a check runs, so it is not
downloaded while the panel is closed. With
[portable stories](../api/portable-stories.md), add the addon's annotations like Storybook's:
`setProjectAnnotations([a11yAddonAnnotations, previewAnnotations])` with
`import * as a11yAddonAnnotations from '@soroe/addon-a11y/preview'`.

## Failing tests on violations

`parameters.a11y.test` decides what a violation means:

| Value              | Effect                                                |
| ------------------ | ----------------------------------------------------- |
| `'todo'` (default) | Reported in the panel and in test output, never fails |
| `'error'`          | Fails the story in `soroe test`, Vitest and bun test  |
| `'off'`            | No check, axe-core is not loaded                      |

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
      // Switch single axe rules off (or on)
      rules: { region: { enabled: false } },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Known problem: report it, but do not fail CI yet
export const LowContrast: Story = {
  args: { backgroundColor: '#dddddd' },
  parameters: { a11y: { test: 'todo' } },
};
```

## Dark mode, themes and languages

Text that is easy to read in the light theme can be too faint in the dark one. List the looks to check as
[modes](./visual-testing.md#modes) and `soroe test` runs every story once as it is and once more in
each mode, with its play function and accessibility check. No screenshots are needed for this.

```tsx file=.soroe/preview.tsx project=modes
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    a11y: { test: 'error' },
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        // Not a global: the browser reports a dark color scheme
        'system dark': { prefersColorScheme: 'dark' },
        japanese: { locale: 'ja' },
      },
    },
  },
};

export default preview;
```

A failure names the mode it happened in. Each mode adds about the time of one more run, so list the
ones that differ. A story leaves a mode out with `disable: true`. Without modes, nothing changes.

## Configuring axe

| Key            | Meaning                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------- |
| `a11y.test`    | `'todo'`, `'error'` or `'off'`, as above                                                 |
| `a11y.config`  | Passed to `axe.configure()` (`rules: [{ id, enabled }]` and the rest)                    |
| `a11y.options` | Passed to `axe.run()`, such as `runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }` |
| `a11y.context` | What to check: a selector, or `{ include, exclude }`                                     |
| `a11y.rules`   | `{ '<rule id>': { enabled: false } }` switches rules off (or back on)                    |
| `a11y.disable` | `true` skips the check, like `test: 'off'`                                               |

As in Storybook, the check covers the page without Soroe's own elements, and the `region` rule
is off (a story is not a whole page).

## Seeing the problem

![The vision filter menu with Deuteranopia chosen: the green and red badges of a dashboard look alike](../images/vision-filter.webp)

The panel has three lists: **Violations**, **Passes** (rules every element met) and **Inconclusive** (axe
could not decide, so look at those yourself; contrast over a background image is a common one). Only
violations count in tests.

In the Accessibility panel, the eye button outlines the elements of the open list on the canvas; click an
outline for a menu with the rule and how to fix it. "Jump to element" scrolls the canvas to it.

The **vision simulator** in the toolbar shows the story as people with low vision or color blindness
might see it: blurred, reduced contrast, deuteranopia, protanopia, tritanopia, achromatopsia and
grayscale. It sets the `vision` global, so it can be pinned in a story with
`globals: { vision: 'deuteranopia' }`. On a docs page it changes the stories, not the text around them.
