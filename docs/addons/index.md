# Addons

Addons extend the catalog: panels next to the story, tools in the toolbar, keyboard shortcuts and full
pages in the UI, and decorators, parameters and globals in the canvas. The built-in features (Controls,
Actions, Interactions, the toolbar tools) are written with the same API.

## Installing addons

List addons in `soroe.config.ts`, as package names or paths:

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [
    // Bundled with soroe
    '@soroe/soroe/addons/themes',
    // A local folder with manager.ts and/or preview.ts
    './addons/notes',
    // With options, passed to the addon's preset
    { name: './addons/flags', options: { strict: true } },
  ],
});
```

```ts file=addons/notes/manager.ts
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

function NotesPanel(): HTMLElement {
  const notes = useParameter('notes', 'No notes for this story.');
  return h('div', { style: 'padding: 12px' }, String(notes));
}

addons.register('acme/notes', () => {
  addons.add('acme/notes/panel', { type: types.PANEL, title: 'Notes', render: () => NotesPanel() });
});
```

```ts file=addons/flags/preset.ts
export const previewAnnotations = (entries: string[] = [], options: { strict?: boolean } = {}) => [
  ...entries,
  options.strict === true ? './strict.ts' : './preview.ts',
];
```

```ts file=addons/flags/preview.ts
export const parameters = { flags: { strict: false } };
```

```ts file=addons/flags/strict.ts
export const parameters = { flags: { strict: true } };
```

An entry is resolved like Storybook resolves `addons` in `main.ts`:

1. if `<name>/preset` exists, it is a [preset](./writing-presets.md): its `managerEntries` and
   `previewAnnotations` say which files to load;
2. otherwise `<name>/manager` and `<name>/preview` are loaded, whichever exist (through the package's
   `exports`, or `manager.ts` / `preview.ts` in a folder);
3. otherwise the build stops with `Could not resolve addon …`.

Built-in features come first, then addons in the order listed. In the canvas, decorators stack in that
order, and those of your preview file are outermost. The dev server rebuilds when the config changes;
reload the page after changing an addon's manager code.

## Bundled addons

These ship with Soroe and are added only when listed, like their Storybook counterparts:

| Entry                               | What it adds                                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `@soroe/soroe/addons/themes`        | Theme switcher for your components ([Themes](../essentials/themes.md))                                                               |
| `@soroe/soroe/addons/i18n`          | A Locale menu ([Locales](./bundled/i18n.md))                                                                                         |
| `@soroe/soroe/addons/pseudo-states` | Force `:hover`, `:focus` and other states ([Pseudo states](./bundled/pseudo-states.md))                                              |
| `@soroe/soroe/addons/devtools`      | Styles of the hovered element, dark mode and other media features, a Console panel ([DevTools](./bundled/devtools.md))               |
| `@soroe/soroe/addons/draw`          | A laser pointer, pens, shapes and text over stories and docs pages, for live reviews ([Draw](./bundled/draw.md))                     |
| `@soroe/soroe/addons/pin-notes`     | Notes on elements of stories, copied as Markdown ([Pin notes](./bundled/pin-notes.md))                                               |
| `@soroe/soroe/addons/export`        | Stories and docs pages as PNG, WebP, SVG or PDF, and the built catalog as a ZIP ([Export](./bundled/export.md))                      |
| `@soroe/soroe/addons/links`         | Links between stories ([Links](./bundled/links.md))                                                                                  |
| `@soroe/soroe/addons/design`        | A Design panel with Figma frames or images ([Design](./bundled/design.md))                                                           |
| `@soroe/soroe/addons/tag-badges`    | Badges for tags in the sidebar and toolbar ([Tag badges](./bundled/tag-badges.md))                                                   |
| `@soroe/soroe/addons/dark-mode`     | A light / dark switch for the catalog UI ([Dark mode](./bundled/dark-mode.md))                                                       |
| `@soroe/soroe/addons/react-router`  | React Router in React stories, and a log panel ([React Router](./bundled/react-router.md))                                           |
| `@soroe/soroe/addons/msw`           | Mock Service Worker in stories ([Mocking network requests](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)) |
| `@soroe/soroe/addons/rtl`           | A button that switches stories to right-to-left ([RTL](./bundled/rtl.md))                                                            |
| `@soroe/soroe/addons/react-i18next` | react-i18next in React stories, switched by the Locale menu ([react-i18next](./bundled/react-i18next.md))                            |

### Addons in their own packages

These are packages of their own. Install them with the same version as `@soroe/soroe`, and list them:

| Package             | What it adds                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@soroe/addon-a11y` | The Accessibility panel, the vision simulator and accessibility checks in tests ([Accessibility tests](../writing-tests/accessibility-testing.md)) |
| `@soroe/addon-mdx`  | Docs pages written in MDX ([MDX](../writing-docs/mdx.md))                                                                                          |

### Storybook addon names

The `addons` list of a Storybook `main.ts` can be copied as it is. Names of addons that Soroe
covers itself need no package installed, except the two that are packages of their own here:

| Listed name                                                                                                                                                                                                                                                                                                                            | Loads                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `@storybook/addon-themes`, `@storybook/addon-links`, `@storybook/addon-designs`, `storybook-addon-pseudo-states`, `storybook-addon-tag-badges`, `storybook-dark-mode`, `@vueless/storybook-dark-mode`, `storybook-addon-remix-react-router`, `storybook-i18n`, `storybook-react-i18next`, `storybook-addon-rtl`, `msw-storybook-addon` | The bundled addon above                                                                            |
| `@storybook/addon-a11y`                                                                                                                                                                                                                                                                                                                | `@soroe/addon-a11y` when it is installed. Without it: nothing, with a warning                      |
| `@storybook/addon-docs`                                                                                                                                                                                                                                                                                                                | `@soroe/addon-mdx`, with the same options, when it is installed. Generated docs pages are built in |
| `@storybook/addon-vitest`, `@storybook/addon-coverage`, `@storybook/addon-mcp`, and the former essentials (`@storybook/addon-essentials`, `-actions`, `-backgrounds`, `-controls`, `-highlight`, `-interactions`, `-measure`, `-outline`, `-toolbars`, `-viewport`)                                                                    | Nothing: these are built in                                                                        |
| `@storybook/addon-onboarding`, `@chromatic-com/storybook`, `@storybook/addon-webpack5-compiler-swc`, `-babel`, `@storybook/addon-styling-webpack`                                                                                                                                                                                      | Nothing, with a warning: there is no counterpart                                                   |

With `managerMode: 'react'`, an installed package of the first row is loaded instead of the bundled
addon (`msw-storybook-addon` is in either mode). Imports still use Soroe's module names (`@soroe/soroe/addons/themes`, not
`@storybook/addon-themes`): see [Migrate from Storybook](../migration.md#3-rewrite-imports).

## Storybook addons

Addon packages written for Storybook's React-based UI can run in a compatibility mode; see
[Storybook addons](./storybook-addons.md).

## Writing addons

- [Write an addon](./writing-addons.md): a step-by-step guide
- [Addon types](./addon-types.md): panels, tools and pages
- [Addons API](./addons-api.md): hooks, the manager API and the preview API
- [Write a preset](./writing-presets.md)
