# Configure

A project is configured with up to three files. All of them are optional.

| File                   | Runs                                      | Holds                                                            | Storybook equivalent    |
| ---------------------- | ----------------------------------------- | ---------------------------------------------------------------- | ----------------------- |
| `soroe.config.ts`      | in Bun, when the catalog starts or builds | Story locations, renderer, addons, features, refs, build options | `.storybook/main.ts`    |
| `.soroe/preview.ts(x)` | in the canvas, around every story         | Parameters, decorators, globals, loaders, global CSS imports     | `.storybook/preview.ts` |
| `.soroe/manager.ts`    | in the catalog UI                         | UI options and theme (`addons.setConfig`)                        | `.storybook/manager.ts` |

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  addons: ['@soroe/soroe/addons/themes'],
  outDir: 'dist/catalog',
});
```

`.soroe/preview.tsx` can also be `catalog.preview.ts(x)` at the project root, or any path set with
`preview` in the config. The [main config reference](../api/main-config.md) lists every option, and the
[preview reference](../api/preview.md) every export of the preview file.

## Bundler plugins: `bunfig.toml`

Bun's dev server takes bundler plugins only from `bunfig.toml`, so that is where plugins for `.vue` and
`.svelte` files, Tailwind CSS or a meta-framework go. `soroe build` reads the same list, so they
are configured once:

```toml file=bunfig.toml
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

Any module whose default export is a Bun plugin works. Paths are resolved from the project folder.
`soroe dev` starts itself again with a generated `bunfig.toml` that adds its own plugins (live
updates, module mocks) to yours, so start it from anywhere; your file is never changed.

A project with a `vite.config.*` can keep its Vite plugins there: see [Projects that use Vite](./vite.md).

## Topics

- [Styling and CSS](./styling-and-css.md)
- [Images, fonts and assets](./images-and-assets.md)
- [Environment variables](./environment-variables.md)
- [Projects that use Vite](./vite.md)
- [Story layout and rendering](./story-layout.md)
- [Sidebar & URLs](./sidebar-and-urls.md)
- [Features and behavior](./features-and-behavior.md)
- [Theming](./theming.md)
- [ESLint plugin](./integration/eslint-plugin.md)
