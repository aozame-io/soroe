# Markdown pages

Plain Markdown files become docs pages too, with no compiler to install. They are rendered with Bun's
built-in Markdown parser (GitHub-flavored, raw HTML filtered like on GitHub).

Two patterns are picked up by default:

- `src/**/*.docs.md`, typically next to a component;
- `docs/**/*.md`, for guides.

```text
src/components/Card.docs.md   → "components/Card", next to the Card stories
docs/getting-started.md       → "getting-started"
```

As with stories, the folder before a glob's first wildcard (`src/`, `docs/`) is left out of the
title. The page's name in the sidebar is its first heading.

Change the globs with `docs` in `web-catalog.config.ts`:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  docs: ['src/**/*.docs.md', 'src/**/*.mdx', 'guides/**/*.md'],
});
```

Markdown pages cannot render stories or components; use [MDX](./mdx.md) for that.
