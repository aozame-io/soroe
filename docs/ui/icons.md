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

- An icon is as large as the text around it and has its color. Give a `size` (pixels, or a CSS length) only
  where that does not fit
- Screen readers skip an icon, because the text next to it says it already. Where there is no text, give the icon a
  `label`, or use an [`IconButton`](./components/buttons.md), which has its own
- `strokeWidth` is the width of the line, 1.3 if you leave it out. Everything else you give goes to the `<svg>`: `className`,
  `style`, `id`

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
