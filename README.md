# Soroe

[![npm](https://img.shields.io/npm/v/@soroe/soroe)](https://www.npmjs.com/package/@soroe/soroe)
[![license](https://img.shields.io/npm/l/@soroe/soroe)](LICENSE)

**[Documentation](https://aozame-io.github.io/soroe/)** · **[Showcase](https://aozame-io.github.io/soroe/demo/showcase/)** · **[Live examples](https://aozame-io.github.io/soroe/examples)**

A lightweight, fast UI component catalog that runs on Bun. Build, document and test components in
isolation, with the stories you already write for Storybook.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/showcase-dark.png">
  <img alt="A Soroe catalog: the components in a sidebar, a shop's dashboard with its figures and latest orders in the canvas, and controls to change it below" src="https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/showcase-light.png">
</picture>

- **CSF compatible**: `Meta`, `StoryObj`, `args`, `argTypes`, `decorators`, `loaders`, `play`,
  `parameters`, `tags` and CSF Factories work as in Storybook, and story ids (and so URLs) follow the
  same rules.
- **Built on Bun**: the dev server, bundler, TypeScript compiler and Markdown parser are Bun's own.
  Story files are indexed without running them ([speed](#speed)).
- **Many renderers**: React 18/19, Preact, Vue 3, Svelte 5, Lit, Angular, hono/jsx, plain HTML and Web
  Components, plus Next.js, Nuxt, SvelteKit and Astro projects. Or bring your own renderer.
- **Light to install**: the catalog UI is small, and it and the testing libraries are bundled in the
  package, so installing it adds no dependencies.
- **Testing included**: interaction tests, accessibility checks and visual regression tests, run in
  headless Chrome with `soroe test`, or with Vitest and bun test.

## Quick start

In a project with your components:

```sh
bun add -d @soroe/soroe
bunx soroe init     # config, preview file and an example story
bunx soroe dev      # http://localhost:6006
```

npm, pnpm and Yarn work too. The `soroe` command finds Bun 1.5 or later, or downloads it once:

```sh
npm i -D @soroe/soroe
npx soroe init
npx soroe dev
```

The package is `@soroe/soroe` and its command is `soroe`. The other commands:

```sh
bunx soroe build           # static catalog in catalog-static/, to host anywhere
bunx soroe test            # render every story in headless Chrome and run its play function
bunx soroe test --visual   # also compare screenshots with the approved ones
```

[Install](docs/get-started/install.md) has the details, and
[Migrate from Storybook](docs/migration.md) the steps for an existing Storybook project.

> [!NOTE]
> Soroe is young and can change from one release to the next. This
> documentation describes 0.1.0-alpha.9, a pre-release: install `@soroe/soroe@alpha` to use
> everything in it. The commands above install 0.0.5. [What's new](docs/whats-new.md) lists what each adds.

## Write a story

```tsx
// src/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Save', onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const Clicked: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onClick).toHaveBeenCalled();
  },
};
```

Each export is a story. The Controls panel edits its args, and the play function is a test:

| [Controls](docs/essentials/controls.md)                                                                                              | [Interaction tests](docs/writing-tests/interaction-testing.md)                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Editing the label, variant and size of a button](https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/controls.png)  | ![The steps of a login form test, all passed](https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/interactions.png)          |
| **[Accessibility checks](docs/writing-tests/accessibility-testing.md)**                                                              | **[Generated docs](docs/writing-docs/autodocs.md)**                                                                                         |
| ![A text field reported for its missing label](https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/accessibility.png) | ![A docs page with the component's stories and args table](https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/autodocs.png) |

## Packages

| Package                                                                      | What it is                                                    |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [`@soroe/soroe`](https://www.npmjs.com/package/@soroe/soroe)                 | The catalog, the `soroe` command and the bundled addons       |
| [`@soroe/addon-a11y`](https://www.npmjs.com/package/@soroe/addon-a11y)       | Accessibility checks with axe-core                            |
| [`@soroe/addon-mdx`](https://www.npmjs.com/package/@soroe/addon-mdx)         | Documentation pages in MDX                                    |
| [`@soroe/eslint-plugin`](https://www.npmjs.com/package/@soroe/eslint-plugin) | Lint rules for story files, for ESLint, oxlint and `bun lint` |

Only the first one is required. To add an addon, install it and list it in `soroe.config.ts`:

```sh
bun add -d @soroe/addon-a11y
```

```ts
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: ['src/**/*.stories.{ts,tsx}'],
  addons: ['@soroe/addon-a11y'],
});
```

The components of Soroe's own screens are a library for your apps too, for React, Preact and hono/jsx:
[`@soroe/ui`](https://www.npmjs.com/package/@soroe/ui) with the icons of
[`@soroe/icons`](https://www.npmjs.com/package/@soroe/icons). A catalog does not need them. See the
[Soroe UI documentation](docs/ui/README.md).

## Speed

Compared with Storybook 11.0.7 (`@storybook/react-vite`) on the same stories:

|                                    | Soroe  | Storybook |
| ---------------------------------- | ------ | --------- |
| **25 stories** (the React example) |        |           |
| Static build                       | 0.16 s | 2.1 s     |
| Dev server start to first story    | 0.57 s | 4.1 s     |
| Saved change on screen             | 8 ms   | 112 ms    |
| **1,263 stories** (Mantine 9.9.1)  |        |           |
| Static build                       | 0.89 s | 14.2 s    |
| Dev server start to first story    | 1.1 s  | 6.8 s     |
| Saved change on screen             | 26 ms  | 165 ms    |

Medians on a 4-core Linux machine; Storybook's builds and starts are with a cold cache. Measured on
2026-12-21 from the source after 0.0.2 (commit `549a516`). The scripts are in
[bench/](bench/README.md).

## Documentation

Everything is in [docs/](docs/README.md), also in [Japanese](docs/ja/README.md) and
[Simplified Chinese](docs/zh/README.md):

- [Get started](docs/get-started/index.md) and [frameworks](docs/get-started/frameworks/index.md)
- [Writing stories](docs/writing-stories/index.md), [docs](docs/writing-docs/index.md) and
  [tests](docs/writing-tests/index.md)
- [Essentials](docs/essentials/index.md), [configuration](docs/configure/index.md) and
  [addons](docs/addons/index.md)
- For AI agents: [manifests](docs/ai/manifests.md), [command-line tools](docs/ai/tools.md),
  [skills](docs/ai/skills.md) and an [MCP server](docs/ai/mcp.md)
- [API reference](docs/api/index.md)
- [Migrate from Storybook](docs/migration.md), [FAQ](docs/faq.md) and [what's new](docs/whats-new.md)

## Contributing

Bug reports and feature requests are welcome as [issues](https://github.com/aozame-io/soroe/issues/new/choose),
in English or Japanese. Soroe is developed by one person for now and does not accept pull requests yet.
Please don't open an issue for a security problem; [SECURITY.md](SECURITY.md) says how to report one privately.

## Development

Every task runs through `mise run <task>` (`mise tasks` lists them). After cloning, `mise install`
sets up the tools and dependencies.

```sh
mise run dev          # the React example catalog (dev:preact, dev:vue, dev:svelte, dev:lit, dev:hono, dev:vanilla...)
mise run check        # the same checks as CI
mise run test:e2e:watch  # watch the end-to-end tests run in a real browser window, one at a time (add -- addonControls to pick some)
mise run test:e2e:ui  # pick end-to-end tests in Playwright's UI mode and step through what they did
mise run test:e2e:record  # record every end-to-end test and play them back to back (e2e-recording/index.html)
mise run docs:check   # type-check and build every code sample in docs/
mise run docs:screenshots -- controls  # retake a screenshot in docs/images/ (all of them: run site:catalogs first, then give no name)
mise run fmt          # format and auto-fix
```

Design notes are in [docs/PLAN.md](docs/PLAN.md) and the comparison with Storybook in
[docs/STORYBOOK-PARITY.md](docs/STORYBOOK-PARITY.md) (both in Japanese).
Releases are published to npm by GitHub Actions when the `version` in package.json is bumped on
main; see [docs/RELEASE.md](docs/RELEASE.md) (in Japanese).

## License

[MIT](LICENSE). The licenses of the bundled libraries are in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Soroe is an independent project, not affiliated with
Storybook or Bun.
