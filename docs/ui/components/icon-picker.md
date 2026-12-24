# Icon picker

`IconPicker` lets the users of your app choose one of the [icons of Soroe](../icons.md), with a style
and a color: for a folder, a label or a project that they make. `IconPickerButton` is a button that
shows the chosen icon and opens the picker beside itself. `PickedIcon` draws what was chosen.

```tsx file=src/FolderIcon.tsx live=560
import { IconPicker, PickedIcon, type IconValue } from '@soroe/ui/react';
import { useState } from 'react';

export default function FolderIcon() {
  const [icon, setIcon] = useState<IconValue>({ name: 'FolderIcon', color: '#3178d8' });
  return (
    <>
      <p>
        <PickedIcon {...icon} size={24} /> Travel
      </p>
      <IconPicker value={icon} onChange={setIcon} />
    </>
  );
}
```

The picker gives one value: the name of the icon, its style and its color. It is plain text, so it can
go into a database as it is.

```json
{ "name": "FolderIcon", "iconStyle": "solid", "color": "#3178d8" }
```

`onChange` runs when an icon is pressed, and when the style or the color of the chosen icon changes.
Before there is an icon, the picker keeps the style and the color for the one that comes. Pass
`value={null}` while nothing is chosen.

<!-- props: IconPicker -->

## Drawing the chosen icon {#drawing}

`PickedIcon` takes the value and draws it, as large as the text around it or in the `size` you give.
Its drawings load when the first one shows, and its place stays empty until then. Give it a `label`
where the icon says something by itself; else screen readers skip it.

A kept value can be wrong, for example after an icon was renamed. A name that is no icon draws nothing,
and a style that is none leaves the style of the theme.

An icon that you know while you write the app does not need it: import that icon from `@soroe/icons`,
and the app gets one drawing instead of all of them.

<!-- props: PickedIcon -->

## Colors {#colors}

The first color is that of the text around the icon (`currentColor`), which changes with the theme.
The seven after it lie in the middle between light and dark: each has a contrast of at least 3:1 on the
surfaces of the light and of the dark theme, so an icon keeps its color in both. The last button opens a
panel for any other color, and nothing checks the contrast of that one.

Give the colors of your brand in `colors`. `onlyColors` takes away the button for any other color:

```tsx file=src/LabelIcon.tsx live=420
import { IconPicker } from '@soroe/ui/react';

const BRAND = [
  { value: '#0e8a8a', title: 'Lagoon' },
  { value: '#c9660a', title: 'Amber' },
];
const ICONS = ['StarIcon', 'HeartIcon', 'FlagIcon', 'BookmarkIcon', 'TagIcon'];

export default function LabelIcon() {
  return (
    <IconPicker
      icons={ICONS}
      iconStyles={['solid', 'line']}
      colors={BRAND}
      onlyColors
      style={{ height: 'auto' }}
    />
  );
}
```

`icons` leaves only the icons you name. For icons without any color of their own, pass `colors={[]}` and
`onlyColors`.

## Styles {#styles}

There are six: `line`, `solid`, `duotone`, `sharp`, `thin` and `bold`. All icons in the picker show the
style and the color that are set. The value always has a style, so the icon looks the same in a
[theme](../theming.md) with another `iconStyle`. To let the theme decide, leave `iconStyle` out of what
you give to `PickedIcon`. `iconStyles` leaves only some to choose from; with one, there is no choice.

## Search {#search}

The names and the search words come in English, Japanese and Chinese, by the `locale` of the picker, of
the [`UiProvider`](../languages.md) or of the page. Any other language gets English. In Japanese and
Chinese, English words find icons too, and so does the name of a component, such as `StarIcon`.

## A button that opens it {#button}

`IconPickerButton` shows the chosen icon and opens the picker in a popup, with the focus in the search
field. A press on an icon closes it. The style and the color can be changed without closing it. Its
`label` is the name of the button: say what the icon is for.

```tsx file=src/ProjectName.tsx live=120
import { IconPickerButton, Stack, type IconValue } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProjectName() {
  const [icon, setIcon] = useState<IconValue | null>(null);
  return (
    <Stack row gap="s">
      <IconPickerButton label="Icon of the project" value={icon} onChange={setIcon} />
      <span>Summer campaign</span>
    </Stack>
  );
}
```

<!-- props: IconPickerButton -->

## Keyboard {#keyboard}

- In the search field, the down arrow goes to the icons, and Enter takes the first one that was found
- In the icons, the arrow keys move as in a grid, Home and End go to the ends of the row, and the up
  arrow in the first row goes back to the search field
- The Tab key stops at one icon only: the chosen one at first, then the one that was left last
- The styles and the colors are radio buttons: the arrow keys choose

## What is loaded {#what-is-loaded}

The drawings are about 10 KB, compressed, and the names 4 to 9 KB more. They are not part of the components: they load
when the first picker or `PickedIcon` shows, and an app that draws neither never loads them. If they do
not come, the picker says so and offers to try again.

A server writes an empty place for a `PickedIcon`, and the browser fills it. Where no script runs in the
browser, such as in an email or in a page of hono/jsx alone, take the icon from `@soroe/icons` by its
name:

```tsx file=src/ServerIcon.tsx
import * as icons from '@soroe/icons/react';

const all = new Map(Object.entries(icons));

export function ServerIcon({ name, color }: { name: string; color: string }) {
  const Drawn = all.get(name);
  return Drawn === undefined ? null : <Drawn color={color} />;
}
```

Not there yet: icons of the app's own, and a list of the ones used lately.
