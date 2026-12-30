# API reference

| Reference                                   | Covers                                                     |
| ------------------------------------------- | ---------------------------------------------------------- |
| [Main config](./main-config.md)             | Every option of `soroe.config.ts`                          |
| [Preview](./preview.md)                     | What `.soroe/preview.ts` can export                        |
| [CSF](./csf.md)                             | Fields of metas and stories                                |
| [Parameters](./parameters.md)               | Every parameter read by Soroe and its bundled addons       |
| [ArgTypes](./arg-types.md)                  | Every field of `argTypes`                                  |
| [Doc blocks](../writing-docs/doc-blocks.md) | The blocks of `@soroe/soroe/blocks`                        |
| [CLI](./cli.md)                             | Commands and options of `soroe`                            |
| [Portable stories](./portable-stories.md)   | `composeStories`, `composeStory`, `setProjectAnnotations`  |
| [Renderer](./renderer.md)                   | Writing a renderer for another UI library                  |
| [Addons API](../addons/addons-api.md)       | `@soroe/soroe/manager`, `@soroe/soroe/preview-api`, events |

## Package entry points

| Import                                                                    | Contents                                                                                                   | Storybook counterpart                 |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `@soroe/soroe`                                                            | `defineConfig`, `definePreview`, types (`Meta`, `StoryObj`, `Preview`...), `composeStories`, `sb`          | `storybook`, `@storybook/<framework>` |
| `@soroe/soroe/test`                                                       | `expect`, `fn`, `spyOn`, `userEvent`, `within`, `screen`, `waitFor`, queries, `mocked`                     | `storybook/test`                      |
| `@soroe/soroe/actions`                                                    | `action`, `actions`, `configureActions`                                                                    | `storybook/actions`                   |
| `@soroe/soroe/preview-api`                                                | Preview hooks, `addons.getChannel()`                                                                       | `storybook/preview-api`               |
| `@soroe/soroe/manager`                                                    | Manager API, hooks, UI helpers                                                                             | `storybook/manager-api`               |
| `@soroe/soroe/ui`                                                         | Buttons, fields, tables and other parts for addons ([Building UI](../addons/addons-api.md#building-ui))    | —                                     |
| `@soroe/soroe/core-server`                                                | The status store for the [server part of an addon](../addons/writing-presets.md#running-in-the-dev-server) | `storybook/internal/core-server`      |
| `@soroe/soroe/theming`                                                    | `create`, `themes`                                                                                         | `storybook/theming`                   |
| `@soroe/soroe/core-events`                                                | Event names                                                                                                | `storybook/internal/core-events`      |
| `@soroe/soroe/viewport`                                                   | `DEVICE_VIEWPORTS`, `INITIAL_VIEWPORTS`, `MINIMAL_VIEWPORTS`                                               | `storybook/viewport`                  |
| `@soroe/soroe/highlight`                                                  | Highlight events                                                                                           | `storybook/highlight`                 |
| `@soroe/soroe/blocks`                                                     | Doc blocks for MDX                                                                                         | `@storybook/addon-docs/blocks`        |
| `@soroe/soroe/vitest`                                                     | Vitest plugin                                                                                              | `@storybook/addon-vitest`             |
| `@soroe/soroe/bun-test`                                                   | `testAllStories`, `testStories`                                                                            | —                                     |
| `@soroe/soroe/playwright`                                                 | `gotoStory`, for tests with Playwright                                                                     | —                                     |
| `@soroe/soroe/<renderer>`                                                 | `react`, `preact`, `vue`, `svelte`, `lit`, `angular`, `hono`, `vanilla` renderers                          | `@storybook/<renderer>`               |
| `@soroe/soroe/plugins/vue`, `/plugins/svelte`, `/plugins/angular`         | Bun plugins that compile Vue, Svelte and Angular components                                                | —                                     |
| `@soroe/soroe/nextjs`, `/nuxt`, `/sveltekit`, `/astro`, `/tanstack-react` | Framework presets, plugins and mocks                                                                       | `@storybook/nextjs` ...               |
| `@soroe/soroe/addons/*`                                                   | Bundled addons                                                                                             | addon packages                        |
| `@soroe/soroe/storybook-compat`                                           | Bun plugin for Storybook addons' preview code                                                              | —                                     |
