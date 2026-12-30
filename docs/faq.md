# FAQ

## Do I need Bun?

The catalog runs on Bun 1.5.0 or later, but you do not have to install it: with npm, pnpm or Yarn, the
`soroe` command uses a Bun it finds or downloads one once ([Install](./get-started/install.md#without-bun)).

## Why does `npx soroe` or a documented feature not work?

The package is `@soroe/soroe`; `soroe` is only the name of its command. Install the package first, then
run `bunx soroe` or `npx soroe` in that project.

If the command runs but an option is unknown, the page may describe something newer than your version:
see [What's new](./whats-new.md).

## Why is it fast?

Bun parses, bundles and serves everything natively, story files are indexed without running them, the
dev server only rebuilds the files you change, and the catalog UI is small. A static
build of a small catalog takes a fraction of a second ([measurements](../README.md#speed)).

## Can I use my Storybook stories?

Yes. CSF 3, CSF 2 function stories and CSF Factories work, with the same ids and URLs. See
[Migrate from Storybook](./migration.md).

## Which UI libraries are supported?

React, Preact, Vue 3, Svelte 5, Lit, Angular, hono/jsx and plain HTML / Web Components, plus Next.js, Nuxt,
SvelteKit, Astro, React Router and TanStack Start projects ([Frameworks](./get-started/frameworks/index.md)). Others can be added with
a [custom renderer](./api/renderer.md).

## Why does a prop have no control?

Controls come from arg values, `argTypes` and the types of the meta's `component`. When the props cannot
be read ([what is read](./writing-docs/autodocs.md#docgen)), give the arg a value in `args`, or describe
it in `argTypes` ([Controls](./essentials/controls.md)). A function has no
value to pick: its row has a field where you can [write JavaScript](./essentials/controls.md#writing-javascript-for-a-function).

## My story does not appear in the sidebar

Check that the file matches `stories` in the config, that the export is not left out with
`excludeStories`, and that it does not have `!dev` or a tag configured with `hideFromSidebar`. `title`
must be a plain string, not a computed value.

## A Vue or Svelte file does not compile

The build stops with `no plugin compiles .vue files` (or `.svelte`): the plugin that compiles them is not set up. Add it to the `bunfig.toml` in your project folder: `@soroe/soroe/plugins/vue` or
`@soroe/soroe/plugins/svelte` ([Vue](./get-started/frameworks/vue.md), [Svelte](./get-started/frameworks/svelte.md)). `soroe init` writes this file in a new project.

## Does Soroe collect telemetry?

No. Nothing is sent anywhere.

## Can the catalog UI be translated?

It comes in English, Japanese and Simplified Chinese, and follows the browser's language. See
[Language](./configure/features-and-behavior.md#language). Stories themselves can switch locales with
the [i18n addon](./addons/bundled/i18n.md).

## How do I report a bug?

Open an [issue on GitHub](https://github.com/aozame-io/soroe/issues/new/choose), in English or Japanese. Feature
requests and differences from Storybook are welcome there too. Soroe is developed by one person for now and
does not accept pull requests yet.

Please don't open an issue for a security problem. Report it privately, as described in
[SECURITY.md](../SECURITY.md).
