# Migrate from Storybook

Soroe reads Component Story Format files, uses Storybook's story ids, and offers the same APIs
under its own module names. Moving a Storybook project over is mostly a matter of moving two config
files and rewriting imports.

## 1. Install and keep your stories where they are

```sh
bun add -d @soroe/soroe
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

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

| Storybook                      | Soroe                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.storybook/main.ts`           | `soroe.config.ts` ([options](./api/main-config.md#compared-with-storybooks-maints))                                                                                                                                                                                                                                                                           |
| `.storybook/preview.ts(x)`     | `.soroe/preview.ts(x)`, unchanged apart from imports. Rename a `preview.js` or `preview.jsx`: only `.ts` and `.tsx` are found                                                                                                                                                                                                                                 |
| `.storybook/manager.ts`        | `.soroe/manager.ts`. One that only calls `addons.setConfig` (with `themes` from `storybook/theming`) works unchanged                                                                                                                                                                                                                                          |
| `.storybook/preview-head.html` | `previewHead` in the config                                                                                                                                                                                                                                                                                                                                   |
| `staticDirs: ['public']`       | `staticDirs: ['public']` (or nothing: `public/` is used automatically)                                                                                                                                                                                                                                                                                        |
| `viteFinal` / `webpackFinal`   | `viteFinal`, and your `vite.config.*` is read too ([Projects that use Vite](./configure/vite.md)). For webpack: Bun plugins in `bunfig.toml` ([Configure](./configure/index.md#bundler-plugins-bunfigtoml)); write `resolve.alias` as tsconfig `paths`: a file a plugin resolves loses its folder's tsconfig in Bun 1.5 (`experimentalDecorators` and others) |

A project that Storybook 11 set up writes its preview with [`definePreview`](./writing-stories/csf-factories.md) and
lists addons in it. Leave `addonA11y()` and `addonDocs()` out: `addons` in `soroe.config.ts` turns Soroe's own on. The
story files import the preview, so change that path too (`../../.storybook/preview` to `../../.soroe/preview`).

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe';

export default definePreview({
  // was: addons: [addonA11y(), addonDocs()]
  parameters: { controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } } },
});
```

## 3. Rewrite imports

| Storybook                                                                                     | Soroe                                                           |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `@storybook/react` (`Meta`, `StoryObj`, `Preview`, `definePreview`), `@storybook/<framework>` | `@soroe/soroe`                                                  |
| `defineMeta`, `definePreview` in Svelte and SvelteKit projects                                | `@soroe/soroe/svelte`                                           |
| `storybook/test`                                                                              | `@soroe/soroe/test`                                             |
| `storybook/actions` (`action`, `actions`)                                                     | `@soroe/soroe/actions`                                          |
| `storybook/preview-api`                                                                       | `@soroe/soroe/preview-api`                                      |
| `storybook/manager-api`                                                                       | `@soroe/soroe/manager`                                          |
| `storybook/theming`                                                                           | `@soroe/soroe/theming`                                          |
| `storybook/viewport` (`INITIAL_VIEWPORTS`, `MINIMAL_VIEWPORTS`)                               | `@soroe/soroe/viewport`                                         |
| `storybook/highlight`                                                                         | `@soroe/soroe/highlight`                                        |
| `storybook/internal/core-events`                                                              | `@soroe/soroe/core-events`                                      |
| `@storybook/addon-docs/blocks`                                                                | `@soroe/soroe/blocks` (MDX pages may keep the Storybook import) |
| `@storybook/addon-themes`                                                                     | `@soroe/soroe/addons/themes`                                    |
| `@storybook/addon-links`                                                                      | `@soroe/soroe/addons/links`                                     |
| `storybook-dark-mode`                                                                         | `@soroe/soroe/addons/dark-mode`                                 |
| `storybook-addon-remix-react-router`                                                          | `@soroe/soroe/addons/react-router`                              |
| `@storybook/nextjs-vite/navigation.mock` and similar mocks                                    | `@soroe/soroe/nextjs/navigation.mock`                           |
| `storybook-react-i18next`                                                                     | `@soroe/soroe/addons/react-i18next`                             |
| `storybook-addon-rtl`                                                                         | `@soroe/soroe/addons/rtl`                                       |
| `msw-storybook-addon`, `msw-storybook-addon/csf3`                                             | `@soroe/soroe/addons/msw`, `@soroe/soroe/addons/msw/csf3`       |

A search and replace over `from '@storybook/react'` and `from 'storybook/test'` covers most files.

If you use `eslint-plugin-storybook`, switch to
[`@soroe/eslint-plugin`](./configure/integration/eslint-plugin.md): the same rules under `@soroe/`.
Its `no-renderer-packages` rule finds the `@storybook/<renderer>` imports that are left.

## 4. Addons

The `addons` list can stay as it is: the names below are understood without installing the packages
([Storybook addon names](./addons/index.md#storybook-addon-names)).

| Storybook addon                                                                                      | Soroe                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Essentials (actions, backgrounds, controls, highlight, measure, outline, toolbars, viewport)         | Built in ([Essentials](./essentials/index.md))                                                                                                                   |
| `@storybook/addon-a11y`                                                                              | Install `@soroe/addon-a11y` ([Accessibility tests](./writing-tests/accessibility-testing.md))                                                                    |
| Interactions                                                                                         | Built in                                                                                                                                                         |
| `@storybook/addon-docs`                                                                              | Built in; MDX pages need `@soroe/addon-mdx` ([MDX](./writing-docs/mdx.md))                                                                                       |
| `@storybook/addon-vitest`                                                                            | `@soroe/soroe/vitest`, or `soroe test`                                                                                                                           |
| `@storybook/addon-coverage`                                                                          | Built in: `soroe test --coverage` ([Test coverage](./writing-tests/test-coverage.md))                                                                            |
| themes, links, pseudo states, designs, i18n, tag badges, dark mode, React Router, react-i18next, RTL | [Bundled addons](./addons/index.md#bundled-addons)                                                                                                               |
| `msw-storybook-addon`                                                                                | Bundled, needs only `msw`; an installed package works as is ([Mocking network requests](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)) |
| Other React addons                                                                                   | [Compatibility mode](./addons/storybook-addons.md), or port them ([Write an addon](./addons/writing-addons.md))                                                  |
| `@chromatic-com/storybook`                                                                           | No equivalent. Use [visual tests](./writing-tests/visual-testing.md), which read `parameters.chromatic` too                                                      |

If you run your stories in Vitest, the Vitest config names Storybook's plugin. Put
[Soroe's](./writing-tests/integrations/vitest.md) in its place. Soroe reads `vite.config.*` too, so a catalog
does not start while that file imports a package you have removed:

```diff
-import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
+import { soroeTest } from '@soroe/soroe/vitest';

-plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
+plugins: [soroeTest()],
```

## 5. Check the differences

- **Prop types are read by Soroe's own [docgen](./writing-docs/autodocs.md#docgen)**, without the TypeScript
  checker: generics and conditional types are shown by name, and props a component takes over from a package
  are left out. Describe those in `argTypes`.
- `title`, `tags`, `name`, `id` and `includeStories` / `excludeStories` must be literals: story files
  are indexed without running them.
- The catalog UI follows the OS light/dark setting, like Storybook's default theme.
- Use `fn` from `@soroe/soroe/test` in stories, and always `await expect(...)` in play functions, as in
  Storybook 9 and later.

Features that are not available yet are listed at the end of each page, and all together in the
[compatibility table](./STORYBOOK-PARITY.md) (in Japanese).

## 6. Run both side by side

Nothing in your stories has to change to stay compatible with Storybook, apart from the import paths.
While migrating, you can keep both tools working on the same files: type-only imports
(`import type { Meta } from '@storybook/react-vite'`) need nothing, and the compatibility plugin maps
`storybook/test`, `storybook/preview-api` and the other Storybook modules to Soroe's. That includes
what a preview file calls from a renderer package: `definePreview`, `setup` of `@storybook/vue3` and
`setCustomElementsManifest` of `@storybook/web-components` (and their `-vite` packages). Story files
that import the decorators of `@storybook/angular` (`moduleMetadata`, `applicationConfig`,
`componentWrapperDecorator`, `argsToTemplate`) work the same way ([Angular](./get-started/frameworks/angular.md)):

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/storybook-compat"]
```

Until you move the preview, let Soroe's take over what Storybook's exports:

```ts nocheck
// .soroe/preview.ts
export { default } from '../.storybook/preview';
```

With React installed, the plugin also lets docs pages use your own React doc blocks, `useOf`,
`parameters.docs.page` / `container` / `components` (see
[Doc blocks](./writing-docs/doc-blocks.md#your-own-blocks-in-react)).

Aliases from `webpackFinal` (`resolve.alias`) become a small Bun plugin in the same list, or `paths` in
tsconfig.json. `viteFinal` keeps its own.

## 7. Remove Storybook

When the catalog has all you need, delete `.storybook/`, take the compatibility plugin out of `bunfig.toml`, and remove
the packages:

```sh
bun remove storybook @storybook/react-vite @storybook/addon-docs @storybook/addon-a11y @storybook/addon-vitest
```

In `addons`, change the Storybook names to the packages you installed (`@soroe/addon-a11y`, `@soroe/addon-mdx`) and drop
the built-in ones. The old names keep working, but the lint rule `no-uninstalled-addons` reports them once their packages
are gone.
