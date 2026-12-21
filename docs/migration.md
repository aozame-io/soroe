# Migrate from Storybook

web-catalog reads Component Story Format files, uses Storybook's story ids, and offers the same APIs
under its own module names. Moving a Storybook project over is mostly a matter of moving two config
files and rewriting imports.

## 1. Install and keep your stories where they are

```sh
bun add -d web-catalog
```

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  // The globs from .storybook/main.ts
  stories: ['src/**/*.mdx', 'src/**/*.stories.{ts,tsx}'],
  renderer: 'react',
});
```

Copy `stories` as it is, without the leading `../` (paths are relative to the project root, not
to `.storybook`): `@(ts|tsx)`, `!(*.internal)` and `{ directory, files, titlePrefix }` entries work
as in Storybook, and MDX files can stay in `stories` or move to `docs`. For a meta-framework, spread
its preset instead of setting `renderer` ([Frameworks](./get-started/frameworks/index.md)).

## 2. Move the config files

| Storybook                      | web-catalog                                                                                                                                                                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.storybook/main.ts`           | `web-catalog.config.ts` ([options](./api/main-config.md#compared-with-storybooks-maints))                                                                                                                                                     |
| `.storybook/preview.ts(x)`     | `.web-catalog/preview.ts(x)`, unchanged apart from imports                                                                                                                                                                                    |
| `.storybook/manager.ts`        | `.web-catalog/manager.ts`. One that only calls `addons.setConfig` (with `themes` from `storybook/theming`) works unchanged                                                                                                                    |
| `.storybook/preview-head.html` | `previewHead` in the config                                                                                                                                                                                                                   |
| `staticDirs: ['public']`       | `staticDirs: ['public']` (or nothing: `public/` is used automatically)                                                                                                                                                                        |
| `viteFinal` / `webpackFinal`   | Bun plugins in `bunfig.toml` ([Configure](./configure/index.md#bundler-plugins-bunfigtoml)). Write `resolve.alias` as tsconfig `paths`: a file a plugin resolves loses its folder's tsconfig in Bun 1.5 (`experimentalDecorators` and others) |

## 3. Rewrite imports

| Storybook                                                                    | web-catalog                                                    |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `@storybook/react` (`Meta`, `StoryObj`, `Preview`), `@storybook/<framework>` | `web-catalog`                                                  |
| `storybook/test`                                                             | `web-catalog/test`                                             |
| `storybook/actions` (`action`, `actions`)                                    | `web-catalog/actions`                                          |
| `storybook/preview-api`                                                      | `web-catalog/preview-api`                                      |
| `storybook/manager-api`                                                      | `web-catalog/manager`                                          |
| `storybook/theming`                                                          | `web-catalog/theming`                                          |
| `storybook/highlight`                                                        | `web-catalog/highlight`                                        |
| `storybook/internal/core-events`                                             | `web-catalog/core-events`                                      |
| `@storybook/addon-docs/blocks`                                               | `web-catalog/blocks` (MDX pages may keep the Storybook import) |
| `@storybook/addon-themes`                                                    | `web-catalog/addons/themes`                                    |
| `@storybook/addon-links`                                                     | `web-catalog/addons/links`                                     |
| `storybook-dark-mode`                                                        | `web-catalog/addons/dark-mode`                                 |
| `storybook-addon-remix-react-router`                                         | `web-catalog/addons/react-router`                              |
| `@storybook/nextjs-vite/navigation.mock` and similar mocks                   | `web-catalog/nextjs/navigation.mock`                           |
| `storybook-react-i18next`                                                    | `web-catalog/addons/react-i18next`                             |

A search and replace over `from '@storybook/react'` and `from 'storybook/test'` covers most files.

If you use `eslint-plugin-storybook`, switch to
[`eslint-plugin-web-catalog`](./configure/integration/eslint-plugin.md): the same rules under `web-catalog/`.
Its `no-renderer-packages` rule finds the `@storybook/<renderer>` imports that are left.

## 4. Addons

The `addons` list can stay as it is: the names below are understood without installing the packages
([Storybook addon names](./addons/index.md#storybook-addon-names)).

| Storybook addon                                                                                 | web-catalog                                                                                                      |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Essentials (actions, backgrounds, controls, highlight, measure, outline, toolbars, viewport)    | Built in ([Essentials](./essentials/index.md))                                                                   |
| `@storybook/addon-a11y`                                                                         | Built in ([Accessibility tests](./writing-tests/accessibility-testing.md))                                       |
| Interactions                                                                                    | Built in                                                                                                         |
| `@storybook/addon-docs`                                                                         | Built in; MDX pages need `web-catalog-addon-mdx` ([MDX](./writing-docs/mdx.md))                                  |
| `@storybook/addon-vitest`                                                                       | `web-catalog/vitest`, or `web-catalog test`                                                                      |
| `@storybook/addon-coverage`                                                                     | Built in: `web-catalog test --coverage` ([Test coverage](./writing-tests/test-coverage.md))                      |
| themes, links, pseudo states, designs, i18n, tag badges, dark mode, React Router, react-i18next | [Bundled addons](./addons/index.md#bundled-addons)                                                               |
| `msw-storybook-addon`                                                                           | Works as is ([Mocking network requests](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)) |
| Other React addons                                                                              | [Compatibility mode](./addons/storybook-addons.md), or port them ([Write an addon](./addons/writing-addons.md))  |
| `@chromatic-com/storybook`                                                                      | No equivalent. Use [visual tests](./writing-tests/visual-testing.md), which read `parameters.chromatic` too      |

## 5. Check the differences

- **Controls are inferred from arg values**, not from TypeScript prop types: describe optional props
  without a default arg in `argTypes`, and write prop descriptions there or as JSDoc on stories.
- `title`, `tags`, `name`, `id` and `includeStories` / `excludeStories` must be literals: story files
  are indexed without running them.
- The catalog UI follows the OS light/dark setting, like Storybook's default theme.
- Use `fn` from `web-catalog/test` in stories, and always `await expect(...)` in play functions, as in
  Storybook 9 and later.

Features that are not available yet are listed at the end of each page, and all together in the
[compatibility table](./STORYBOOK-PARITY.md) (in Japanese).

## 6. Run both side by side

Nothing in your stories has to change to stay compatible with Storybook, apart from the import paths.
While migrating, you can keep both tools working on the same files: type-only imports
(`import type { Meta } from '@storybook/react-vite'`) need nothing, and the compatibility plugin maps
`storybook/test`, `storybook/preview-api` and the other Storybook modules to web-catalog's:

```toml file=bunfig.toml
[serve.static]
plugins = ["web-catalog/storybook-compat"]
```

Aliases from `viteFinal` / `webpackFinal` (`resolve.alias`) become a small Bun plugin in the same
list, or `paths` in tsconfig.json.
