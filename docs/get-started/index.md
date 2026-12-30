# Get started

Soroe is a workshop for building and reviewing UI components on their own, outside your app.
You describe each interesting state of a component as a **story**, and Soroe gives you a
browsable catalog of them: a sidebar of every component, a canvas that renders the selected story,
and panels to change its inputs, watch its events, run its interaction tests and check its
accessibility.

![A catalog of a task app's components, showing a dashboard page with its controls](../images/overview-light.png)

To see it in motion, watch the [video tour](./video-tour.md).

It runs on [Bun](https://bun.sh). Bun bundles, transpiles and serves the catalog, so a static build
of a small catalog takes a fraction of a second and the dev server picks up a saved file almost at once.
Stories use the Component Story Format (CSF), the same format Storybook uses, so most existing
stories work without changes (see [Migrate from Storybook](../migration.md)).

## Where to go next

| Page                                  | What you learn                                                                                                                                           |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Install](./install.md)               | Add Soroe to a project and start the dev server                                                                                                          |
| [What's a story?](./whats-a-story.md) | Write your first stories and see how args turn into renders                                                                                              |
| [Browse stories](./browse-stories.md) | Find your way around the catalog: sidebar, canvas, toolbar, panels                                                                                       |
| [Frameworks](./frameworks/index.md)   | Set up React, Preact, Vue, Svelte, Lit, Angular, hono/jsx or plain HTML, or a project of Next.js, Nuxt, SvelteKit, Astro, React Router or TanStack Start |

After that, [Writing stories](../writing-stories/index.md) covers the story format in depth,
[Writing docs](../writing-docs/index.md) turns stories into documentation, and
[Writing tests](../writing-tests/index.md) shows how the same stories become tests.

## What you need

- Bun 1.5.0 or later. You can also install Soroe with npm, pnpm or Yarn: when no suitable Bun
  is found, the `soroe` command downloads one the first time it runs (see
  [Install](./install.md#without-bun)).
- One of the supported UI libraries, or none at all (plain HTML strings, DOM nodes and Web Components
  work too).
- Chrome or Chromium, only for `soroe test` (rendering every story headlessly).
