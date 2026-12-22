# Live examples

These catalogs are built with `soroe build` from the [`examples/`](../examples) folder each time the
source changes. Change args in the Controls panel, run the play functions in the Interactions
panel, and look at the generated docs pages.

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

## Addons

[This React catalog](https://aozame-io.github.io/soroe/demo/addons/) turns on several
[addons](./addons/index.md): accessibility checks, pseudo states, DevTools-like tools, links, designs, MSW, locales and MDX pages.
Its source is in [`examples/react`](../examples/react).
