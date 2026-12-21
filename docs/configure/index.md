# Configure

A project is configured with up to three files. All of them are optional.

| File                         | Runs                                      | Holds                                                            | Storybook equivalent    |
| ---------------------------- | ----------------------------------------- | ---------------------------------------------------------------- | ----------------------- |
| `web-catalog.config.ts`      | in Bun, when the catalog starts or builds | Story locations, renderer, addons, features, refs, build options | `.storybook/main.ts`    |
| `.web-catalog/preview.ts(x)` | in the canvas, around every story         | Parameters, decorators, globals, loaders, global CSS imports     | `.storybook/preview.ts` |
| `.web-catalog/manager.ts`    | in the catalog UI                         | UI options and theme (`addons.setConfig`)                        | `.storybook/manager.ts` |

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  addons: ['web-catalog/addons/themes'],
  outDir: 'dist/catalog',
});
```

`.web-catalog/preview.tsx` can also be `catalog.preview.ts(x)` at the project root, or any path set with
`preview` in the config. The [main config reference](../api/main-config.md) lists every option, and the
[preview reference](../api/preview.md) every export of the preview file.

## Bundler plugins: `bunfig.toml`

Bun's dev server takes bundler plugins only from `bunfig.toml`, so that is where plugins for `.vue` and
`.svelte` files, Tailwind CSS or a meta-framework go. `web-catalog build` reads the same list, so they
are configured once:

```toml file=bunfig.toml
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

Any module whose default export is a Bun plugin works. Paths are resolved from the project folder.
`web-catalog dev` starts itself again with a generated `bunfig.toml` that adds its own plugins (live
updates, module mocks) to yours, so start it from anywhere; your file is never changed.

## Topics

- [Styling and CSS](./styling-and-css.md)
- [Images, fonts and assets](./images-and-assets.md)
- [Environment variables](./environment-variables.md)
- [Story layout and rendering](./story-layout.md)
- [Sidebar & URLs](./sidebar-and-urls.md)
- [Features and behavior](./features-and-behavior.md)
- [Theming](./theming.md)
