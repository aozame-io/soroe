# Live examples

These catalogs are built with `soroe build` from the [`examples/`](../examples) folder. Change args in the Controls panel, run the play functions in the Interactions panel, and look at the generated docs pages.

## Start here: the showcase

**[Open the showcase](https://aozame-io.github.io/soroe/demo/showcase/)**: the catalog of a small
coffee shop with the React [addons](./addons/index.md) turned on. A **Try this** panel says what to look at in each story:

- every kind of [control](./essentials/controls.md), [actions](./essentials/actions.md) and
  [viewports](./essentials/viewport.md)
- [brand themes](./essentials/themes.md), [dark mode](./addons/bundled/dark-mode.md) and
  [three languages](./addons/bundled/react-i18next.md), one of them right to left
- [form tests](./writing-tests/interaction-testing.md) to step through, and
  [accessibility checks](./writing-tests/accessibility-testing.md) with a story that fails
- mocked [requests](./writing-stories/mocking-data-and-modules/mocking-network-requests.md),
  [modules](./writing-stories/mocking-data-and-modules/mocking-modules.md) and
  [routes](./addons/bundled/react-router.md)
- [pseudo states](./addons/bundled/pseudo-states.md), [designs](./addons/bundled/design.md),
  [tag badges](./addons/bundled/tag-badges.md) and [links](./addons/bundled/links.md)
- [DevTools-like tools](./addons/bundled/devtools.md): styles under the pointer, reduced motion, the console
- [MDX pages](./writing-docs/mdx.md), and the Vue and Svelte catalogs
  [in the same sidebar](./sharing/composition.md)
- [Baseline checks](./writing-tests/baseline.md), [screen flows](./writing-docs/screen-flows.md), rulers and the
  [color picker](./essentials/color-picker.md), device frames, and a test that fails
- [the stories a change touched, and each of them before and after](./sharing/compare.md): the showcase is built
  like the preview of a pull request

Its page **Guide / Everything to try** lists every feature with the story to try it on, and what only works on
the dev server.

Its source is in [`examples/showcase`](../examples/showcase). For a catalog with little more than
components and stories, look at [plain React](https://aozame-io.github.io/soroe/demo/react/).

## Soroe UI

**[Open Soroe UI](https://aozame-io.github.io/soroe/demo/ui/)**: the components Soroe's own screens are
made of, and more for everyday web apps, for Preact, React and hono/jsx. It shows a whole design
system in Soroe: tokens, a list of components, keyboard tests and accessibility checks, in light and
dark. Its source is in [`packages/ui`](../packages/ui).

## One app, seven renderers

The same shop admin: ten components and 45 stories, with form tests in play functions and a page whose
requests are mocked with [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md).

| Catalog                                                    | Source                                            | Guide                                        |
| ---------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------- |
| [React](https://aozame-io.github.io/soroe/demo/react/)     | [`examples/apps/react`](../examples/apps/react)   | [React](./get-started/frameworks/react.md)   |
| [Preact](https://aozame-io.github.io/soroe/demo/preact/)   | [`examples/apps/preact`](../examples/apps/preact) | [Preact](./get-started/frameworks/preact.md) |
| [Vue](https://aozame-io.github.io/soroe/demo/vue/)         | [`examples/apps/vue`](../examples/apps/vue)       | [Vue](./get-started/frameworks/vue.md)       |
| [Svelte](https://aozame-io.github.io/soroe/demo/svelte/)   | [`examples/apps/svelte`](../examples/apps/svelte) | [Svelte](./get-started/frameworks/svelte.md) |
| [Lit](https://aozame-io.github.io/soroe/demo/lit/)         | [`examples/apps/lit`](../examples/apps/lit)       | [Lit](./get-started/frameworks/lit.md)       |
| [hono/jsx](https://aozame-io.github.io/soroe/demo/hono/)   | [`examples/apps/hono`](../examples/apps/hono)     | [hono/jsx](./get-started/frameworks/hono.md) |
| [Plain HTML](https://aozame-io.github.io/soroe/demo/html/) | [`examples/apps/html`](../examples/apps/html)     | [HTML](./get-started/frameworks/html.md)     |

## Frameworks and styling

| Catalog                                                          | Source                                        | Guide                                              |
| ---------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------- |
| [Next.js](https://aozame-io.github.io/soroe/demo/nextjs/)        | [`examples/nextjs`](../examples/nextjs)       | [Next.js](./get-started/frameworks/nextjs.md)      |
| [Nuxt](https://aozame-io.github.io/soroe/demo/nuxt/)             | [`examples/nuxt`](../examples/nuxt)           | [Nuxt](./get-started/frameworks/nuxt.md)           |
| [SvelteKit](https://aozame-io.github.io/soroe/demo/sveltekit/)   | [`examples/sveltekit`](../examples/sveltekit) | [SvelteKit](./get-started/frameworks/sveltekit.md) |
| [Astro](https://aozame-io.github.io/soroe/demo/astro/)           | [`examples/astro`](../examples/astro)         | [Astro](./get-started/frameworks/astro.md)         |
| [Tailwind CSS](https://aozame-io.github.io/soroe/demo/tailwind/) | [`examples/tailwind`](../examples/tailwind)   | [Styling and CSS](./configure/styling-and-css.md)  |
