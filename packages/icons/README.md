# @soroe/icons

Icons for Preact, React and hono/jsx. One component each, so your app gets only the icons it imports.

```sh
npm install @soroe/icons@alpha
```

```tsx
import { SearchIcon } from '@soroe/icons/react'; // or /preact, /hono

<SearchIcon />; // as large as the text around it, in its color
<SearchIcon size={24} color="teal" strokeWidth={1} />;
<SearchIcon label="Search" />; // screen readers say the label, and skip an icon without one
```

- No dependencies, no CSS and no hooks. In React, server components can draw them.
- They follow your theme: size and color are those of the text, and `--soroe-icon-stroke` in your CSS sets the line of all icons in an element.
- Your editor shows each icon next to its name while you type.
- They fit into every `icon` of `@soroe/ui`: `<IconButton icon={<SearchIcon />} label="Search" />`.

See [all icons](https://aozame-io.github.io/soroe/ui/icons).

MIT © aozame-io
