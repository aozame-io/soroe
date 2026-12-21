# API reference

| Reference                                   | Covers                                                     |
| ------------------------------------------- | ---------------------------------------------------------- |
| [Main config](./main-config.md)             | Every option of `web-catalog.config.ts`                    |
| [Preview](./preview.md)                     | What `.web-catalog/preview.ts` can export                  |
| [CSF](./csf.md)                             | Fields of metas and stories                                |
| [Parameters](./parameters.md)               | Every parameter read by web-catalog and its bundled addons |
| [ArgTypes](./arg-types.md)                  | Every field of `argTypes`                                  |
| [Doc blocks](../writing-docs/doc-blocks.md) | The blocks of `web-catalog/blocks`                         |
| [CLI](./cli.md)                             | Commands and options of `web-catalog`                      |
| [Portable stories](./portable-stories.md)   | `composeStories`, `composeStory`, `setProjectAnnotations`  |
| [Renderer](./renderer.md)                   | Writing a renderer for another UI library                  |
| [Addons API](../addons/addons-api.md)       | `web-catalog/manager`, `web-catalog/preview-api`, events   |

## Package entry points

| Import                                                | Contents                                                                                          | Storybook counterpart                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `web-catalog`                                         | `defineConfig`, `definePreview`, types (`Meta`, `StoryObj`, `Preview`...), `composeStories`, `sb` | `storybook`, `@storybook/<framework>` |
| `web-catalog/test`                                    | `expect`, `fn`, `spyOn`, `userEvent`, `within`, `screen`, `waitFor`, queries, `mocked`            | `storybook/test`                      |
| `web-catalog/preview-api`                             | Preview hooks, `addons.getChannel()`                                                              | `storybook/preview-api`               |
| `web-catalog/manager`                                 | Manager API, hooks, UI helpers                                                                    | `storybook/manager-api`               |
| `web-catalog/theming`                                 | `create`, `themes`                                                                                | `storybook/theming`                   |
| `web-catalog/core-events`                             | Event names                                                                                       | `storybook/internal/core-events`      |
| `web-catalog/highlight`                               | Highlight events                                                                                  | `storybook/highlight`                 |
| `web-catalog/blocks`                                  | Doc blocks for MDX                                                                                | `@storybook/addon-docs/blocks`        |
| `web-catalog/msw`                                     | `http`, `graphql`, `HttpResponse`, `delay`, `passthrough`                                         | `msw`                                 |
| `web-catalog/vitest`                                  | Vitest plugin                                                                                     | `@storybook/addon-vitest`             |
| `web-catalog/bun-test`                                | `testAllStories`, `testStories`                                                                   | —                                     |
| `web-catalog/<renderer>`                              | `react`, `preact`, `vue`, `svelte`, `lit`, `hono`, `vanilla` renderers                            | `@storybook/<renderer>`               |
| `web-catalog/plugins/vue`, `/plugins/svelte`          | Bun plugins for `.vue` and `.svelte`                                                              | —                                     |
| `web-catalog/nextjs`, `/nuxt`, `/sveltekit`, `/astro` | Framework presets, plugins and mocks                                                              | `@storybook/nextjs` ...               |
| `web-catalog/addons/*`                                | Bundled addons                                                                                    | addon packages                        |
| `web-catalog/storybook-compat`                        | Bun plugin for Storybook addons' preview code                                                     | —                                     |

The `fn`, `find`, `type`, `waitFor`, `assert` and `sleep` exported from `web-catalog` itself are older
helpers kept for compatibility. In new code, use those of `web-catalog/test`: only its `fn` spies work
with its `expect`.
