# Icons

_Added after 0.0.3 ([what's new](../whats-new.md))._

`@soroe/icons` has the everyday icons for an app, one component each. Your app gets only the icons it imports,
each around 0.1 KB, and there are no dependencies, styles or settings. It works without Soroe UI, too.

```sh
bun add @soroe/icons@alpha
```

```tsx file=src/Signature.tsx live
import { CheckIcon, HeartIcon, StarIcon } from '@soroe/icons/react';

export default function Signature() {
  return (
    <>
      <p>
        <CheckIcon /> Saved
      </p>
      <p style={{ fontSize: 24, color: 'crimson' }}>
        <HeartIcon /> With love
      </p>
      <p>
        <StarIcon label="Favorite" size={32} strokeWidth={1} />
      </p>
    </>
  );
}
```

For Preact import from `@soroe/icons/preact`, for hono/jsx from `@soroe/icons/hono`. In React, server
components can draw them, and then no JavaScript of the icon goes to the browser.

## Size, color and line

Left alone, an icon follows the text around it. To change many at once, use CSS on an element around them, such as your
theme. To change one, use its props:

| Prop          | Left out                     | For all icons in an element |
| ------------- | ---------------------------- | --------------------------- |
| `size`        | As large as the text (`1em`) | `font-size`                 |
| `color`       | The color of the text        | `color`                     |
| `strokeWidth` | 1.3, on a grid of 16×16      | `--soroe-icon-stroke`       |

```tsx file=src/Ratings.tsx live
import { HeartIcon, StarIcon } from '@soroe/icons/react';

export default function Ratings() {
  return (
    <p style={{ fontSize: 24, color: 'teal' }}>
      <StarIcon /> <StarIcon fill="currentColor" /> <StarIcon size={40} strokeWidth={0.8} />{' '}
      <HeartIcon label="Favorite" color="crimson" />
    </p>
  );
}
```

A bolder line for the whole app:

```css
:root {
  --soroe-icon-stroke: 1.5;
}
```

Dark mode and the other themes need nothing more: the icons change with the text, without drawing anything again. Everything
else you give goes to the `<svg>`: `className`, `style`, `id`.

To fill a closed shape, such as a star that is chosen, pass `fill="currentColor"`. Arrows do not turn around by themselves in a
language that is read from the right: use `scale: -1 1` in CSS with `:dir(rtl)`.

## Accessibility

- **Next to a text**, an icon needs nothing. Screen readers skip it, because the text says it already
- **In a button with only an icon**, the button has the name, not the icon: `<IconButton icon={<TrashIcon />} label="Delete" />`,
  or `aria-label` on a `<button>` of your own
- **An icon that says something by itself**, such as a star for a favorite, gets a `label`. Say what it means, not what it
  looks like: "Favorite", not "Star"
- **Color**: an icon that people need to understand must have a contrast of at least 3:1 with what is behind it (WCAG 1.4.11). Do not say
  something with the color alone
- **Thin lines** are hard to see. At 16px, a `strokeWidth` below 1 is thinner than a pixel. Use it only for large icons
- **High contrast**: when the system replaces the colors, the icons take those of the text, whatever their `color` prop says

## In Soroe UI

The props with the name `icon` take the element. The component gives it its size, so leave `size` out.

```tsx file=src/InUi.tsx live
import { SaveIcon, SearchIcon, SettingsIcon } from '@soroe/icons/react';
import { Button, IconButton, NavList, Stack } from '@soroe/ui/react';

export default function InUi() {
  return (
    <Stack>
      <Stack row>
        <Button>
          <SaveIcon /> Save
        </Button>
        <IconButton icon={<SettingsIcon />} label="Settings" />
      </Stack>
      <NavList label="Pages" items={[{ title: 'Search', href: '#search', icon: <SearchIcon /> }]} />
    </Stack>
  );
}
```

An icon of any other set works the same way, and gets the same size: `icon={<Star />}`.

## All icons

Press an icon to copy the line that imports it.

<div class="soroe-github-only">

The list is on the [website](https://aozame-io.github.io/soroe/ui/icons), not in this file on GitHub.

</div>

<IconList />

The type of every icon is `Icon`, for a list or a prop of your own:

```tsx file=src/Links.tsx live
import { HomeIcon, MailIcon, SettingsIcon, type Icon } from '@soroe/icons/react';

const LINKS: { text: string; icon: Icon }[] = [
  { text: 'Home', icon: HomeIcon },
  { text: 'Messages', icon: MailIcon },
  { text: 'Settings', icon: SettingsIcon },
];

export default function Links() {
  return LINKS.map(({ text, icon: Picture }) => (
    <p key={text}>
      <Picture /> {text}
    </p>
  ));
}
```
