# @soroe/icons

Icons for Preact, React and hono/jsx. One component each, so your app gets only the icons it imports.

```sh
npm install @soroe/icons
```

```tsx
import { SearchIcon } from '@soroe/icons/react'; // or /preact, /hono

<SearchIcon />; // as large as the text around it, in its color
<SearchIcon size={24} color="teal" strokeWidth={1} />;
<SearchIcon label="Search" />; // screen readers say the label, and skip an icon without one
```

Every icon comes in four styles:

```tsx
import { StarIcon } from '@soroe/icons/react';

<StarIcon />; // line
<StarIcon solid />; // solid: `solid={isFavorite}` shows a state
<StarIcon tone={0.2} />; // two-tone
```

```css
/* For all icons in an element, such as your theme */
:root {
  --soroe-icon-solid: 1; /* solid */
  --soroe-icon-tone: 0.2; /* two-tone */
  --soroe-icon-cap: square; /* sharp, together with the next line */
  --soroe-icon-join: miter;
  --soroe-icon-stroke: 1.8; /* bold; 1 is thin */
}
```

- An app that is solid everywhere can import from `@soroe/icons/react/solid`: the same names, without the line drawings.
- No dependencies, no CSS and no hooks. In React, server components can draw them.
- They follow your theme: size and color are those of the text, and CSS variables set the line and the style of all icons in an element.
- Your editor shows each icon next to its name while you type.
- They fit into every `icon` of `@soroe/ui`: `<IconButton icon={<SearchIcon />} label="Search" />`.

See [all icons](https://aozame-io.github.io/soroe/ui/icons).

MIT © aozame-io
