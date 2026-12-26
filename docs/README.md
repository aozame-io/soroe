# Soroe documentation

These pages are also a website: <https://aozame-io.github.io/soroe/>. They are also in
[Japanese](./ja/README.md) and [Simplified Chinese](./zh/README.md).

Soroe is a Bun-native workshop for building, documenting and testing UI components in isolation.
It reads Component Story Format files, so stories written for Storybook work with few or no changes.

## Get started

- [Introduction](./get-started/index.md)
- [Install](./get-started/install.md)
- [What's new](./whats-new.md): what 0.1.0-alpha.9 adds to 0.1.0-alpha.8, and how to install it
- [What's a story?](./get-started/whats-a-story.md)
- [Browse stories](./get-started/browse-stories.md)
- [Live examples](./examples.md)
- [Gallery](./gallery.md)
- [Frameworks](./get-started/frameworks/index.md): [React](./get-started/frameworks/react.md),
  [Preact](./get-started/frameworks/preact.md), [Vue](./get-started/frameworks/vue.md),
  [Svelte](./get-started/frameworks/svelte.md), [Lit](./get-started/frameworks/lit.md),
  [Angular](./get-started/frameworks/angular.md),
  [hono/jsx](./get-started/frameworks/hono.md), [HTML & Web Components](./get-started/frameworks/html.md),
  [Next.js](./get-started/frameworks/nextjs.md), [Nuxt](./get-started/frameworks/nuxt.md),
  [SvelteKit](./get-started/frameworks/sveltekit.md), [Astro](./get-started/frameworks/astro.md),
  [React Router](./get-started/frameworks/react-router.md),
  [TanStack Router and Start](./get-started/frameworks/tanstack-react.md)

## Writing stories

- [How to write stories](./writing-stories/index.md)
- [Args](./writing-stories/args.md)
- [Parameters](./writing-stories/parameters.md)
- [Decorators](./writing-stories/decorators.md)
- [Play function](./writing-stories/play-function.md)
- [Loaders](./writing-stories/loaders.md)
- [Tags](./writing-stories/tags.md)
- [Naming components and hierarchy](./writing-stories/naming-components-and-hierarchy.md)
- [Stories for multiple components](./writing-stories/stories-for-multiple-components.md)
- [Mocking data and modules](./writing-stories/mocking-data-and-modules/index.md):
  [network requests](./writing-stories/mocking-data-and-modules/mocking-network-requests.md),
  [modules](./writing-stories/mocking-data-and-modules/mocking-modules.md),
  [providers](./writing-stories/mocking-data-and-modules/mocking-providers.md)
- [Compose screens](./writing-stories/compose-screens.md)
- [CSF Factories](./writing-stories/csf-factories.md)
- [TypeScript](./writing-stories/typescript.md)

## Writing docs

- [Overview](./writing-docs/index.md)
- [Autodocs](./writing-docs/autodocs.md)
- [MDX](./writing-docs/mdx.md)
- [Markdown pages](./writing-docs/markdown.md)
- [Doc blocks](./writing-docs/doc-blocks.md)
- [Code panel](./writing-docs/code-panel.md)
- [Screen flows](./writing-docs/screen-flows.md)
- [Slides](./writing-docs/slides.md)

## Testing

- [How to test UIs](./writing-tests/index.md)
- [Interaction tests](./writing-tests/interaction-testing.md)
- [Accessibility tests](./writing-tests/accessibility-testing.md)
- [Visual tests](./writing-tests/visual-testing.md)
- [Baseline checks](./writing-tests/baseline.md)
- [Test coverage](./writing-tests/test-coverage.md)
- [Testing in CI](./writing-tests/in-ci.md)
- [Vitest and bun test](./writing-tests/integrations/vitest.md)
- [Stories in unit tests](./writing-tests/integrations/stories-in-unit-tests.md)
- [Stories in end-to-end tests](./writing-tests/integrations/stories-in-end-to-end-tests.md)

## Sharing

- [Overview](./sharing/index.md)
- [Publish](./sharing/publish.md)
- [Embed](./sharing/embed.md)
- [Links in other places](./sharing/links.md)
- [Composition](./sharing/composition.md)
- [Compare before and after](./sharing/compare.md)

## AI

- [Manifests](./ai/manifests.md)
- [Agent tools](./ai/tools.md)
- [Agent skills](./ai/skills.md)
- [MCP server](./ai/mcp.md)

## Essentials

- [Overview](./essentials/index.md)
- [Actions](./essentials/actions.md)
- [Backgrounds](./essentials/backgrounds.md)
- [Color picker](./essentials/color-picker.md)
- [Controls](./essentials/controls.md)
- [Highlight](./essentials/highlight.md)
- [Measure & outline](./essentials/measure-and-outline.md)
- [Themes](./essentials/themes.md)
- [Toolbars & globals](./essentials/toolbars-and-globals.md)
- [Viewport](./essentials/viewport.md)

## Configure

- [Overview](./configure/index.md)
- [Styling and CSS](./configure/styling-and-css.md)
- [Images, fonts and assets](./configure/images-and-assets.md)
- [Environment variables](./configure/environment-variables.md)
- [Projects that use Vite](./configure/vite.md)
- [Story layout and rendering](./configure/story-layout.md)
- [Sidebar & URLs](./configure/sidebar-and-urls.md)
- [Features and behavior](./configure/features-and-behavior.md)
- [Theming](./configure/theming.md)
- [ESLint plugin](./configure/integration/eslint-plugin.md)

## Addons

- [Using addons](./addons/index.md)
- Bundled: [Locales](./addons/bundled/i18n.md), [Pseudo states](./addons/bundled/pseudo-states.md), [DevTools](./addons/bundled/devtools.md),
  [Draw](./addons/bundled/draw.md), [Pin notes](./addons/bundled/pin-notes.md), [Export](./addons/bundled/export.md),
  [Links](./addons/bundled/links.md), [Design](./addons/bundled/design.md),
  [Tag badges](./addons/bundled/tag-badges.md), [Dark mode](./addons/bundled/dark-mode.md),
  [React Router](./addons/bundled/react-router.md),
  [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md), [react-i18next](./addons/bundled/react-i18next.md),
  [RTL](./addons/bundled/rtl.md)
- [Write an addon](./addons/writing-addons.md)
- [Addon types](./addons/addon-types.md)
- [Addons API](./addons/addons-api.md)
- [Write a preset](./addons/writing-presets.md)
- [Storybook addons (compatibility mode)](./addons/storybook-addons.md)

## API reference

- [Overview and entry points](./api/index.md)
- [Main config](./api/main-config.md)
- [Preview](./api/preview.md)
- [CSF](./api/csf.md)
- [Parameters](./api/parameters.md)
- [ArgTypes](./api/arg-types.md)
- [CLI](./api/cli.md)
- [Portable stories](./api/portable-stories.md)
- [Renderer](./api/renderer.md)

## Diagrams

- [Diagram editor](./diagram.md)
- [Diagram app](./diagram-app.md)

## Najimu (Soroe UI)

The components that Soroe's own screens grew out of are a library for your apps too. It was called Soroe UI, and is
now [Najimu](https://aozame-io.github.io/najimu/), with a repository, a guide and packages of its own.

## More

- [Migrate from Storybook](./migration.md)
- [FAQ](./faq.md)

## For contributors

These pages are written in Japanese:

- [PLAN.md](./PLAN.md): design decisions
- [STORYBOOK-PARITY.md](./STORYBOOK-PARITY.md): feature-by-feature comparison with Storybook
- [ACCESSIBILITY.md](./ACCESSIBILITY.md): how Soroe's own screens meet WCAG 2.2 AA, criterion by criterion
- [RELEASE.md](./RELEASE.md): how versions are published to npm
- [MERGE.md](./MERGE.md): what a pull request must meet before it is merged into main
- [TEST-QUALITY.md](./TEST-QUALITY.md): how well the tests catch bugs, checked by breaking the code on purpose
- [AI-AGENTS.md](./AI-AGENTS.md): a survey of what Storybook and similar tools offer AI agents
- [_translations.md](./_translations.md): how the Japanese and Chinese pages are kept up to date

Every code sample in these pages is type-checked, built and run (`mise run docs:check`, and
`mise run test:docs` in Chrome). Samples are written on top of the small project in
[`_fixture/`](./_fixture/README.md); see `scripts/docsSnippets.ts` for the conventions. The screenshots in
`images/` are taken from the example catalog with `mise run docs:screenshots`.
