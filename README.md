# Soroe

A lightweight, fast UI component catalog that runs on Bun. Build, document and test components in
isolation, with the stories you already write for Storybook.

- **CSF compatible**: `Meta`, `StoryObj`, `args`, `argTypes`, `decorators`, `loaders`, `play`,
  `parameters`, `tags` and CSF Factories work as in Storybook, and story ids (and so URLs) follow the
  same rules.
- **Built on Bun**: the dev server, bundler, TypeScript compiler and Markdown parser are Bun's own.
  Story files are indexed without running them. A static build of a small catalog takes tens of
  milliseconds.
- **Many renderers**: React 18/19, Preact, Vue 3, Svelte 5, Lit, hono/jsx, plain HTML and Web
  Components, plus Next.js, Nuxt, SvelteKit and Astro projects. Or bring your own renderer.
- **Light at runtime**: the catalog UI uses no framework, and the testing libraries are bundled in
  the package, so installing it adds no dependencies. Accessibility checks (axe-core) and MDX are
  separate addons, installed only by the projects that use them.
- **Testing included**: interaction tests, accessibility checks and visual regression tests, run in
  headless Chrome with `soroe test`, or with Vitest and bun test.

## Quick start

```sh
bun add -d @soroe/soroe
bunx soroe init     # config, preview file and an example story
bunx soroe dev      # http://localhost:6006
bunx soroe build    # static catalog in catalog-static/
bunx soroe test     # render every story, run play functions and a11y checks
```

npm, pnpm and Yarn work too: the `soroe` command finds Bun, or downloads it once.

```tsx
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

## Documentation

Everything is in [docs/](docs/README.md):

- [Get started](docs/get-started/index.md) and [frameworks](docs/get-started/frameworks/index.md)
- [Writing stories](docs/writing-stories/index.md), [docs](docs/writing-docs/index.md) and
  [tests](docs/writing-tests/index.md)
- [Essentials](docs/essentials/index.md), [configuration](docs/configure/index.md) and
  [addons](docs/addons/index.md)
- [API reference](docs/api/index.md)
- [Migrate from Storybook](docs/migration.md)

## Contributing

Soroe is developed by one person for now and does not accept issues or pull requests yet. To report a
security problem, see [SECURITY.md](SECURITY.md).

## Development

Every task runs through `mise run <task>` (`mise tasks` lists them). After cloning, `mise install`
sets up the tools and dependencies.

```sh
mise run dev          # the React example catalog (dev:preact, dev:vue, dev:svelte, dev:lit, dev:hono, dev:vanilla...)
mise run check        # the same checks as CI
mise run docs:check   # type-check and build every code sample in docs/
mise run fmt          # format and auto-fix
```

Design notes are in [docs/PLAN.md](docs/PLAN.md) and the comparison with Storybook in
[docs/STORYBOOK-PARITY.md](docs/STORYBOOK-PARITY.md) (both in Japanese).
Releases are published to npm by GitHub Actions when the `version` in package.json is bumped on
main; see [docs/RELEASE.md](docs/RELEASE.md) (in Japanese).
