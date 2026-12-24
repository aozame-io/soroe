# Theming

Every color, size and font of Soroe UI is a CSS variable that begins with `--soroe-`. Change the variable, and
all components follow.

## Light and dark

The theme is light, unless you give `UiProvider` another one: `dark`, or `system` to follow the setting of the device.
Change it from anywhere inside with `useUi`, and save the choice in `onChange`:

```tsx file=src/ThemedApp.tsx
import { SegmentedControl, UiProvider, useUi, type Theme } from '@soroe/ui/react';

const THEMES: { id: Theme; title: string }[] = [
  { id: 'light', title: 'Light' },
  { id: 'dark', title: 'Dark' },
  { id: 'system', title: 'System' },
];
const saved = THEMES.find(({ id }) => id === localStorage.getItem('theme'))?.id ?? 'system';

function ThemeSwitch() {
  const { theme, setTheme } = useUi();
  return <SegmentedControl label="Theme" items={THEMES} selected={theme} onSelect={setTheme} />;
}

export function ThemedApp() {
  return (
    <UiProvider theme={saved} onChange={({ theme }) => localStorage.setItem('theme', theme)}>
      <ThemeSwitch />
    </UiProvider>
  );
}
```

Changing the theme draws no component again: only the CSS variables change.

### Pages drawn on a server

Write the theme on the `<html>` element too. The first paint is then already right, before any JavaScript has run:

```tsx nocheck
<html lang="en" data-soroe-theme={theme}>
  <body>
    <UiProvider theme={theme}>{children}</UiProvider>
  </body>
</html>
```

If people can choose the theme, the server has to know their choice. Save it in a cookie in `onChange`, for example. `system` needs
nothing of that kind.

### A part of the page

A `UiProvider` inside another one changes only what you give it. The background is yours to paint:

```tsx file=src/DarkPart.tsx live
import { Button, Heading, Stack, Switch, UiProvider } from '@soroe/ui/react';

const box = {
  padding: 'var(--soroe-space-xl)',
  background: 'var(--soroe-bg)',
  borderRadius: 'var(--soroe-radius-m)',
};

export default function DarkPart() {
  return (
    <UiProvider theme="dark">
      <div style={box}>
        <Stack>
          <Heading level={2}>Always dark</Heading>
          <Switch defaultChecked>Notifications</Switch>
          <Stack row>
            <Button tone="primary">Save</Button>
            <Button>Cancel</Button>
          </Stack>
        </Stack>
      </div>
    </UiProvider>
  );
}
```

## Your own colors

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

Give `UiProvider` your `tokens`: colors, corners, sizes and fonts. A color is one value for both themes, or one for each:

```tsx file=src/OwnLook.tsx live
import { Button, Stack, Switch, UiProvider, type Tokens } from '@soroe/ui/react';

const tokens: Tokens = {
  accent: { light: '#0f7b4d', dark: '#5fd39f' },
  radius: 10,
  controlHeight: 36,
};

export default function OwnLook() {
  return (
    <UiProvider tokens={tokens}>
      <Stack row>
        <Button tone="primary">Save</Button>
        <Button>Cancel</Button>
        <Switch defaultChecked>Notifications</Switch>
      </Stack>
    </UiProvider>
  );
}
```

- What belongs to a color comes with it: the text on it (black or white, whichever has more contrast), the pale one behind text, and
  `accentText`, the accent dark or light enough to be read as text. Give one of them too, and yours is used.
- `radius`, `controlHeight` and `fontSize` are in px. The smaller and larger ones follow. `iconStyle` is the [style of the icons](./icons.md#styles): `'line'`, `'solid'` or `'duotone'`. `iconCorners: 'sharp'` makes them sharp, `iconStroke` is the width of their line, and `iconTone` is how strongly two-tone icons are filled, where 0.2 is not right.
- A `UiProvider` inside keeps them, and changes only the tokens you give it.
- New tokens draw none of the components inside again. Keep the object outside the component, or in its state.

Where a color is the only sign, as in a switch or a slider, it has to stand out from the page by 3:1. A light yellow does not in the light theme, so
these parts use a darker shade of it, and in the dark theme a lighter one of a dark color. Buttons keep the color you gave.

The tokens are written in `style` attributes. If your Content-Security-Policy forbids them, use CSS.

### In CSS

You can set the variables in your CSS instead, for light, for dark, and for `system` if you use it. Your CSS is not in a layer, so it wins:

```css
:root,
[data-soroe-theme] {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
}

@media (prefers-color-scheme: dark) {
  [data-soroe-theme='system'] {
    --soroe-accent: #5fd39f;
    --soroe-on-accent: #0f1012;
  }
}
```

`:root` alone is not enough: `UiProvider` sets the theme on an element of its own, whose values are nearer. Here nothing is worked out for
you: check 4.5:1 for `--soroe-on-accent` on `--soroe-accent`, and for `--soroe-accent-text` (the accent, unless you set it) on `--soroe-bg` and
`--soroe-surface`.

## The variables

Colors:

- `--soroe-bg`, `--soroe-surface`, `--soroe-surface-raised`, `--soroe-surface-hover`: the page, what lies on it, what
  lies higher, such as cards and menus (a little lighter in dark), and a row under the pointer
- `--soroe-text`, `--soroe-text-muted`: text, and text that only supports it
- `--soroe-border`: lines and the edges of boxes
- `--soroe-accent`, `--soroe-accent-soft`, `--soroe-on-accent`, `--soroe-accent-text`: the main color, a pale one behind text, text on
  the main color, and the main color as text, which is the same unless you change it
- `--soroe-accent-mark`, `--soroe-on-accent-mark`: the main color where it is the only sign, as in a checkbox, and what lies on it
- `--soroe-success`, `--soroe-warning`, `--soroe-danger`, each with a `-soft` one: states. Not for decoration. `--soroe-on-danger` is the text on
  `--soroe-danger`
- `--soroe-button-bg`, `--soroe-button-border`, `--soroe-input-bg`, `--soroe-input-border`, `--soroe-input-text`,
  `--soroe-switch-on`, `--soroe-switch-off`, `--soroe-switch-knob`: one kind of control only

Sizes and type, the same in both themes:

- `--soroe-space-2xs` to `--soroe-space-3xl`: 2, 4, 6, 8, 12, 16, 24 and 32px
- `--soroe-text-s` to `--soroe-text-2xl`: 12, 14, 16, 20 and 32px
- `--soroe-weight-normal`, `--soroe-weight-medium`, `--soroe-weight-bold`: 400, 600 and 600
- `--soroe-radius-s`, `--soroe-radius-m`, `--soroe-radius-input`, `--soroe-radius-full`: corners
- `--soroe-control-s`, `--soroe-control-m`, `--soroe-control-l`, `--soroe-control-xl`: the heights of controls, 24, 28, 32 and 40px
- `--soroe-shadow-s`, `--soroe-shadow-m`: shadows
- `--soroe-motion-fast`, `--soroe-motion-slow`, `--soroe-motion-loop`: how long things move. All are 0 for
  people who ask their system for less motion
- `--soroe-motion-wait`: how long loading may take before anything says so, 0.3s. It stays for people who ask for less motion

The [Soroe UI catalog](https://aozame-io.github.io/soroe/demo/ui/) shows all of them with their values, on
its page about tokens. `--soroe-base-*` are the raw colors behind these names. Do not use them: they change without notice.

Use the same variables in your own CSS, and your parts fit in with the components in both themes.

## Fonts

By default the font is the one of the system.

### The typeface of Soroe UI

_Added after 0.0.5 ([what's new](../whats-new.md))._

Soroe UI has a typeface of its own, the one of Soroe's screens: Geist and Geist Mono, with the Latin letters only, 43 KB for
both. Import it once, anywhere in your app:

```ts nocheck
import '@soroe/ui/fonts.css';
```

`--soroe-font` and `--soroe-font-mono` name these fonts first, so nothing else changes. Japanese and Chinese text stays in the
font of the system, or in a font that you load. An app that never imports the file carries no font.

### Your own fonts

To use your own, load it and give it as `font` and `fontMono` in the [tokens](#your-own-colors), or set the variables:

```css
:root {
  --soroe-font: 'Inter', 'Noto Sans JP', system-ui, sans-serif;
  --soroe-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

Name a font for each script your app shows. Inter, for one, has no Japanese or Chinese characters.

## Motion

_Added after 0.0.5 ([what's new](../whats-new.md))._

Components move only to show where something came from or went:

- Dialogs, drawers and toasts come in and go out. Menus, lists of choices, popovers and tooltips come in, and go at once
- The mark of the selected tab or segment slides to the next one
- The rows of a `SortableList` and the toasts that stay glide to their new places
- A `Disclosure` opens and closes to its height, in browsers that can. `Progress` and `Meter` fill up to a new value

Nothing moves for people who ask their system for less motion. To turn it off for everyone, set the lengths to 0:

```css
:root {
  --soroe-motion-fast: 0s;
  --soroe-motion-slow: 0s;
}
```

A closed dialog or toast stays in the page for the 0.15 seconds in which it fades. In your tests, wait for it to go, for
example with `waitFor`. What opens can be found as visible at once.

## Change one component

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

Buttons, fields and most other controls take `size` (`s`, `m` or `l`) and `accent`. Links, tabs, progress bars, meters and calendars take
`accent` only:

```tsx file=src/OwnButtons.tsx live
import { Button, Stack, TextField } from '@soroe/ui/react';

export default function OwnButtons() {
  return (
    <Stack>
      <Stack row>
        <Button size="s">Small</Button>
        <Button>Medium</Button>
        <Button size="l" tone="primary">
          Large
        </Button>
        <Button tone="primary" accent={{ light: '#b3261e', dark: '#ffb4ab' }}>
          Another color
        </Button>
      </Stack>
      <TextField aria-label="City" size="l" style={{ maxWidth: '20rem' }} />
    </Stack>
  );
}
```

The text on the color is black or white by itself, as with `tokens`. Use another color to tell something, such as a brand to sign in with, and `tokens` for
the look of the app.

`className` and `style` are for the place of a component in your page, such as its width. With `accent`, `style` has to be an object.

Do not write CSS against the class names of the components themselves (`soroe-button-btn`). They are an inner detail
and can change in any version.
