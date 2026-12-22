# Theming

_Added after 0.0.3 ([what's new](../whats-new.md))._

Every color, size and font of Soroe UI is a CSS variable that begins with `--soroe-`. Change the variable, and
all components follow.

## Light and dark

The theme is an attribute. Without it, the page is light:

```html
<html data-soroe-theme="dark"></html>
```

Soroe UI does not follow the system by itself, because only your app knows whether it has a dark theme. To
follow it, run this in the `<head>`, before the page is drawn:

```html
<script>
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    document.documentElement.dataset.soroeTheme = dark.matches ? 'dark' : 'light';
  };
  dark.addEventListener('change', apply);
  apply();
</script>
```

The attribute also works on a part of the page. Text color and background are inherited from outside, so
set them again there:

```tsx file=src/DarkPart.tsx live
import { Button, Heading, Stack, Switch } from '@soroe/ui/react';

const dark = {
  padding: 'var(--soroe-space-xl)',
  color: 'var(--soroe-text)',
  background: 'var(--soroe-bg)',
  borderRadius: 'var(--soroe-radius-m)',
};

export default function DarkPart() {
  return (
    <div data-soroe-theme="dark" style={dark}>
      <Stack>
        <Heading level={2}>Always dark</Heading>
        <Switch defaultChecked>Notifications</Switch>
        <Stack row>
          <Button tone="primary">Save</Button>
          <Button>Cancel</Button>
        </Stack>
      </Stack>
    </div>
  );
}
```

## Your own colors

Set the variables in your CSS, for light and for dark. Your CSS is not in a layer, so it wins:

```css
:root {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
  --soroe-switch-on: #0f7b4d;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
  --soroe-switch-on: #5fd39f;
}
```

Write both. A value on `:root` alone would also replace the one of the dark theme.

The built-in colors have enough contrast, which your own may not. Check them against what they sit on: 4.5:1 for text (`--soroe-on-accent` on `--soroe-accent`, `--soroe-accent` on
`--soroe-bg` and `--soroe-surface`), 3:1 for the edges of fields and switches. The [color picker](../essentials/color-picker.md)
and the [accessibility tests](../writing-tests/accessibility-testing.md) of Soroe tell you.

## The variables

Colors:

- `--soroe-bg`, `--soroe-surface`, `--soroe-surface-hover`: the page, what lies on it, and a row under the pointer
- `--soroe-text`, `--soroe-text-muted`: text, and text that only supports it
- `--soroe-border`: lines and the edges of boxes
- `--soroe-accent`, `--soroe-accent-soft`, `--soroe-on-accent`: the main color, a pale one behind text, and text on
  the main color
- `--soroe-success`, `--soroe-warning`, `--soroe-danger`, each with a `-soft` one: states. Not for decoration
- `--soroe-button-bg`, `--soroe-button-border`, `--soroe-input-bg`, `--soroe-input-border`, `--soroe-input-text`,
  `--soroe-switch-on`, `--soroe-switch-off`, `--soroe-switch-knob`: one kind of control only

Sizes and type, the same in both themes:

- `--soroe-space-2xs` to `--soroe-space-3xl`: 2, 4, 6, 8, 12, 16, 24 and 32px
- `--soroe-text-s` to `--soroe-text-2xl`: 12, 14, 16, 20 and 32px
- `--soroe-weight-normal`, `--soroe-weight-medium`, `--soroe-weight-bold`: 400, 600 and 700
- `--soroe-radius-s`, `--soroe-radius-m`, `--soroe-radius-input`, `--soroe-radius-full`: corners
- `--soroe-control-s`, `--soroe-control-m`, `--soroe-control-l`: the heights of controls, 24, 28 and 32px
- `--soroe-shadow-s`, `--soroe-shadow-m`: shadows
- `--soroe-motion-fast`, `--soroe-motion-slow`, `--soroe-motion-loop`: how long things move. All are 0 for
  people who ask their system for less motion

The [Soroe UI catalog](https://aozame-io.github.io/soroe/demo/ui/) shows all of them with their values, on
its page about tokens. `--soroe-base-*` are the raw colors behind these names. Do not use them: they change without notice.

Use the same variables in your own CSS, and your parts fit in with the components in both themes.

## Fonts

By default the font is the one of the system. To use your own, load it and set the variable:

```css
:root {
  --soroe-font: 'Inter', 'Noto Sans JP', system-ui, sans-serif;
  --soroe-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

Name a font for each script your app shows. Inter, for one, has no Japanese or Chinese characters.

## Change one component

Most components take a `className`. Use it for the place of a component in your page, such as its width:

```tsx file=src/WideButton.tsx
import { Button } from '@soroe/ui/react';

export const WideButton = () => <Button className="full-width">Continue</Button>;
```

Do not write CSS against the class names of the components themselves (`soroe-button-btn`). They are an inner detail
and can change in any version.
