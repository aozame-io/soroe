# FAQ

## Do I need Bun?

The catalog runs on Bun 1.5.0 or later, but you do not have to install it: with npm, pnpm or Yarn, the
`web-catalog` command uses a Bun it finds or downloads one once ([Install](./get-started/install.md#without-bun)).

## Why is it fast?

Bun parses, bundles and serves everything natively, story files are indexed without running them, the
dev server only rebuilds the files you change, and the catalog UI ships without a framework. A static
build of a small catalog takes tens of milliseconds.

## Can I use my Storybook stories?

Yes. CSF 3, CSF 2 function stories and CSF Factories work, with the same ids and URLs. See
[Migrate from Storybook](./migration.md).

## Which UI libraries are supported?

React, Preact, Vue 3, Svelte 5, Lit, hono/jsx and plain HTML / Web Components, plus Next.js, Nuxt,
SvelteKit and Astro projects ([Frameworks](./get-started/frameworks/index.md)). Others can be added with
a [custom renderer](./api/renderer.md).

## Why does a prop have no control?

Controls come from arg values and `argTypes`; TypeScript types are not read. Give the arg a value in
`args`, or describe it in `argTypes` ([Controls](./essentials/controls.md)).

## My story does not appear in the sidebar

Check that the file matches `stories` in the config, that the export is not left out with
`excludeStories`, and that it does not have `!dev` or a tag configured with `hideFromSidebar`. `title`
must be a plain string, not a computed value.

## A Vue or Svelte file does not compile

Add the plugin to the `bunfig.toml` in your project folder: `web-catalog/plugins/vue` or
`web-catalog/plugins/svelte` ([Vue](./get-started/frameworks/vue.md), [Svelte](./get-started/frameworks/svelte.md)).

## Does web-catalog collect telemetry?

No. Nothing is sent anywhere.

## Can the catalog UI be translated?

No, the UI is in English only. Stories themselves can switch locales with the
[i18n addon](./addons/bundled/i18n.md).

## How do I report a bug?

Open an issue in the repository with a minimal project that reproduces it.
