# Composition

Composition shows other catalogs inside yours: their stories appear in your sidebar under a heading of
their own, are searchable, and open in your canvas. Use it to browse a design system next to the app
that uses it, or several teams' catalogs in one place. It works with other web-catalog builds and with
Storybook builds (version 6 or later).

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  refs: {
    design: { title: 'Design system', url: 'https://design.example.com' },
    legacy: { title: 'Legacy', url: 'https://legacy.example.com/storybook', expanded: false },
    // Temporarily turned off
    experiments: false,
  },
});
```

- The key (`design`) is a short id. Stories of a ref get ids like `design_button--primary`, the same
  scheme as Storybook, so links to `?path=/story/design_button--primary` work.
- `expanded: false` starts the ref collapsed in the sidebar.
- The other catalog must allow cross-origin requests for its `index.json` (or `stories.json` for
  Storybook 6). The web-catalog dev server and `web-catalog preview` already do.
- The canvas loads the ref's own `iframe.html`. Panels such as Controls belong to that catalog: the
  panel offers a link to open the story there.
- A ref that cannot be loaded is left out of the sidebar, with a warning in the browser console.

**Not yet supported:** composing catalogs found in your dependencies' `package.json` automatically.
