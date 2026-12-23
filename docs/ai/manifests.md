# Manifests

Soroe writes Storybook 11's **manifests**: short JSON files that describe your components, their
props and how to use them, so an AI coding agent can find a component and use it with the right props
instead of grepping the sources or inventing an API.

| URL                          | What it holds                                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `/manifests/components.json` | Every component that has stories: name, description, summary, and links to its props and story snippets           |
| `/manifests/docs.json`       | Every MDX or Markdown page that is not attached to a component, with a summary and a link to its source           |
| `/manifests/components.html` | Both, readable by people, with the problems met while reading them (use it to check what agents will see)         |
| `/services/…`                | The details the manifests link to with `$ref`: each component's docgen, its stories' snippets, each page's source |

They are written by `soroe build` (next to `index.json`) and served by `soroe dev`, in the layout
Storybook 11.0 writes (`"v": 1`).

## What goes in

- **Components**: one entry per component id (the part of a story id before `--`). The props come from
  the same docgen as the [ArgTypes block](../writing-docs/autodocs.md#docgen) (`reactDocgenTypescript`
  for JSX components, a TypeScript description for Vue). The description is the JSDoc above the meta,
  or else the component's; `@summary` and other JSDoc tags of the component are kept. The meta's
  [`subcomponents`](../writing-stories/stories-for-multiple-components.md#subcomponents) are described the
  same way, inside the component's entry.
- **Stories**: each story with a code snippet made from its args, read from the source without running it:

  ```tsx nocheck
  const Primary = () => <Button label="Save" variant="primary" onClick={fn()} />;
  ```

  A story with its own `render` shows that function. Vue stories become a single-file component
  with the args as attributes. Args that can't be read statically (an imported value, `fn()` in Vue,
  a spread of something else than another story's `args`) are named in the story's `warning`.

- **Imports**: the story file's imports that the snippets use.
- **Docs pages**: MDX pages with `<Meta of={…} />` are listed under their component; other MDX and
  Markdown pages go into `docs.json`.

## Leaving things out

Every story and docs page has the `manifest` tag by default. Remove it to leave one out:

```ts file=src/components/Button.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { label: 'Save' } };
// not shown to agents
export const Internal: Story = { args: { label: 'Debug' }, tags: ['!manifest'] };
```

`tags: ['!manifest']` on the meta leaves out the whole file, and `<Meta tags={['!manifest']} />` an MDX page.

To write neither of them (manifests that an [addon adds](../addons/writing-presets.md#adding-manifests) are still written):

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  features: { componentsManifest: false },
});
```

## Using them from an agent

Soroe's own [MCP server for a built catalog](./mcp.md#a-built-catalog) reads these files: `soroe mcp <url>`
on the agent's machine, or a function next to the published files.

Storybook's MCP library, `@storybook/mcp`, also reads them as they are: point its
`manifestProvider` at a Soroe build (or at the dev server) to give agents the `docs-list`, `docs-show`
and `docs-show-story` tools. For a published catalog:

```ts nocheck
import { createStorybookMcpHandler } from '@storybook/mcp';

const handler = await createStorybookMcpHandler({
  manifestProvider: async (_request, path) =>
    (await fetch(new URL(path, 'https://ui.example.com/'))).text(),
});

Bun.serve({
  port: 6100,
  fetch: (request) =>
    new URL(request.url).pathname === '/mcp'
      ? handler(request)
      : new Response(null, { status: 404 }),
});
```

On the command line, [`soroe tools`](./tools.md) prints the same documentation from these files.

The dev server also has its own [MCP endpoint](./mcp.md) at `/mcp` with the same tools.

Svelte components and custom elements (`renderer: 'lit'`) are described as TypeScript interfaces and
lists, with their stories as Svelte files and `html` templates, as Storybook writes them. Components of
plain HTML catalogs are listed with their stories but without props or snippets.

**Not yet supported:** components whose stories are in `*.stories.svelte` files are listed without props
and snippets.

**Differs from Storybook:** props are read by Soroe's own docgen, in react-docgen-typescript's shape
(Storybook 11 uses react-component-meta, vue-component-meta and others that run the TypeScript
compiler). For Lit, an `onSomething` arg is shown as a listener (`@something=${…}`), which is what Soroe
renders; Storybook shows a property.
Snippets keep the args as written in the story file rather than reformatting them. Storybook's
`template` (used for live snippets) is not written.
