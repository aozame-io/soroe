# Composition

Composition shows other catalogs inside yours: their stories appear in your sidebar under a heading of
their own, are searchable, and open in your canvas. Use it to browse a design system next to the app
that uses it, or several teams' catalogs in one place. It works with other Soroe builds and with
Storybook builds (version 6 or later).

![A story of the Vue catalog open from the sidebar of the React showcase; the panel says which catalog it comes from, with a link to open it there](../images/composition.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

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
  Storybook 6). `soroe preview` already does. The Soroe dev server allows pages on the same machine and pages of
  the [allowed hosts](../api/main-config.md#security).
- The search also looks in the ref's docs and descriptions when it is a Soroe build with a
  `soroe-search.json` (added after 0.0.3) that can be read without signing in.
- The canvas loads the ref's own `iframe.html`. Panels such as Controls belong to that catalog: the
  panel offers a link to open the story there.
- A ref that cannot be loaded has no entries in the sidebar. Below the tree, the sidebar names it
  with its address and a **Try again** button, as Storybook does; the browser console has a warning.

- Without a `title`, the label is made from the key (`design-system` becomes "Design System").
- `build --test` and `soroe test` leave composed catalogs out.
- A **dev server** can only be composed by a catalog on the same machine, unless it sets
  [`security.insecureRemoteIframeEmbed`](../api/main-config.md#security).

## Private catalogs

The browser loads the other catalog itself, so a catalog behind a login works when your browser may see
it:

- **Cookies.** When a catalog refuses the request, it is asked again with the reader's cookies for that
  site. The server then has to answer with your catalog's address in `access-control-allow-origin` (not
  `*`) and with `access-control-allow-credentials: true`, and its cookies need `SameSite=None; Secure`.
- **A sign-in page.** A catalog that answers `index.json` with status 401 and the JSON
  `{ "loginUrl": "https://…" }` gets a **Sign in** button in the sidebar. It opens that page in a window;
  when the window is closed, the catalog is loaded again. This is the answer Storybook expects too.
- **Basic authentication.** Put the user and password in the url: `https://user:password@design.example.com`.
  They are sent as an `Authorization` header with the index. The stories themselves are shown in an
  iframe, where the browser asks for the password on its own. Everyone who can open your catalog can read
  this password in its page, so do not use one that opens anything else.

## Catalogs of your dependencies

A package can say where its catalog is published, in its `package.json`:

```json
{
  "name": "@acme/design-system",
  "storybook": { "title": "Acme design system", "url": "https://design.example.com" }
}
```

Projects that list the package in `dependencies` or `devDependencies` then show that catalog without
any configuration. To leave it out, or to point it somewhere else, use the package name as the key:

```ts file=soroe.config.ts project=dependencies
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  refs: {
    '@acme/design-system': { disable: true },
    '@acme/icons': { title: 'Icons (local)', url: 'http://localhost:7007' },
  },
});
```
