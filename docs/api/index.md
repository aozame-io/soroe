# API reference

| Reference                                   | Covers                                                    |
| ------------------------------------------- | --------------------------------------------------------- |
| [Main config](./main-config.md)             | Every option of `soroe.config.ts`                         |
| [Preview](./preview.md)                     | What `.soroe/preview.ts` can export                       |
| [CSF](./csf.md)                             | Fields of metas and stories                               |
| [Parameters](./parameters.md)               | Every parameter read by soroe and its bundled addons      |
| [ArgTypes](./arg-types.md)                  | Every field of `argTypes`                                 |
| [Doc blocks](../writing-docs/doc-blocks.md) | The blocks of `soroe/blocks`                              |
| [CLI](./cli.md)                             | Commands and options of `soroe`                           |
| [Portable stories](./portable-stories.md)   | `composeStories`, `composeStory`, `setProjectAnnotations` |
| [Renderer](./renderer.md)                   | Writing a renderer for another UI library                 |
| [Addons API](../addons/addons-api.md)       | `soroe/manager`, `soroe/preview-api`, events              |

## Package entry points

| Import                                          | Contents                                                                                          | Storybook counterpart                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `soroe`                                         | `defineConfig`, `definePreview`, types (`Meta`, `StoryObj`, `Preview`...), `composeStories`, `sb` | `storybook`, `@storybook/<framework>` |
| `soroe/test`                                    | `expect`, `fn`, `spyOn`, `userEvent`, `within`, `screen`, `waitFor`, queries, `mocked`            | `storybook/test`                      |
| `soroe/preview-api`                             | Preview hooks, `addons.getChannel()`                                                              | `storybook/preview-api`               |
| `soroe/manager`                                 | Manager API, hooks, UI helpers                                                                    | `storybook/manager-api`               |
| `soroe/theming`                                 | `create`, `themes`                                                                                | `storybook/theming`                   |
| `soroe/core-events`                             | Event names                                                                                       | `storybook/internal/core-events`      |
| `soroe/highlight`                               | Highlight events                                                                                  | `storybook/highlight`                 |
| `soroe/blocks`                                  | Doc blocks for MDX                                                                                | `@storybook/addon-docs/blocks`        |
| `soroe/vitest`                                  | Vitest plugin                                                                                     | `@storybook/addon-vitest`             |
| `soroe/bun-test`                                | `testAllStories`, `testStories`                                                                   | —                                     |
| `soroe/<renderer>`                              | `react`, `preact`, `vue`, `svelte`, `lit`, `hono`, `vanilla` renderers                            | `@storybook/<renderer>`               |
| `soroe/plugins/vue`, `/plugins/svelte`          | Bun plugins for `.vue` and `.svelte`                                                              | —                                     |
| `soroe/nextjs`, `/nuxt`, `/sveltekit`, `/astro` | Framework presets, plugins and mocks                                                              | `@storybook/nextjs` ...               |
| `soroe/addons/*`                                | Bundled addons                                                                                    | addon packages                        |
| `soroe/storybook-compat`                        | Bun plugin for Storybook addons' preview code                                                     | —                                     |

The `fn`, `find`, `type`, `waitFor`, `assert` and `sleep` exported from `soroe` itself are older
helpers kept for compatibility. In new code, use those of `soroe/test`, as you would
`storybook/test`.
