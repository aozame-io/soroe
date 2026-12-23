# MCP server

_Added after 0.0.2 ([what's new](../whats-new.md))._

The dev server answers MCP (Model Context Protocol) requests at `/mcp`, like Storybook 11's
`@storybook/addon-mcp`. Agents that connect to it get the docs tools without running commands.

```sh
bunx soroe dev          # then point the agent at http://localhost:6006/mcp
```

For Claude Code, for example:

```sh
claude mcp add --transport http soroe http://localhost:6006/mcp
```

## Tools

| Tool                        | Same as                                 | Arguments                                                                              |
| --------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------- |
| `stories-preview`           | `soroe tools stories preview`           | `stories` (array, required)                                                            |
| `stories-changed`           | `soroe tools stories changed`           | `since` (string)                                                                       |
| `stories-find-by-component` | `soroe tools stories find-by-component` | `componentPaths` (array, required), `maxDistance` (integer)                            |
| `review-create`             | `soroe tools review create`             | `title`, `description` (strings), `collections`, `changedFiles` (arrays), all required |
| `test-run`                  | `soroe tools test run`                  | `files` (array), `stories` (array), `changed` (boolean or string), `a11y` (boolean)    |
| `docs-list`                 | `soroe tools docs list`                 | `withStoryIds` (boolean)                                                               |
| `docs-show`                 | `soroe tools docs show`                 | `id` (string, required); with `refs` also `storybookId`                                |
| `docs-show-story`           | `soroe tools docs show-story`           | `storyId`, or `componentId` and `storyName`; with `refs` also `storybookId`            |
| `inspect-dom`               | `soroe tools inspect dom` (soroe only)  | `storyId` (string, required), `args`, `globals` (objects), `viewport` (string)         |
| `inspect-a11y-tree`         | `soroe tools inspect a11y-tree`         | the same                                                                               |
| `inspect-screenshot`        | `soroe tools inspect screenshot`        | the same, and `path` (string) to also save the PNG                                     |

`inspect-screenshot` answers with the image as MCP image content, next to the text. Its `path` must be a
`.png` file inside the project.

`stories-preview` and `review-create` links point at the address the agent reached `/mcp` on.

The answers are the same text as the [agent tools](./tools.md) print, with tools named the MCP way
(`docs-show` instead of `bunx soroe tools docs show`); the docs tools answer the same as
`@storybook/mcp` for the same catalog. They read the catalog as it is: after you save a file, the next call sees the
change. `initialize` returns instructions that tell the agent to list the components first and to
use only documented props.

Open the address in a browser to see the tools and the command to connect.

## Another path

`/mcp` is always on. To move it, list Storybook's addon name with its `endpoint` option (the package
does not need to be installed):

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: '@storybook/addon-mcp', options: { endpoint: '/tools/mcp' } }],
});
```

## Protocol

The endpoint speaks MCP's Streamable HTTP transport: JSON-RPC requests as `POST`, answered with JSON
(no server-sent events, no sessions). Requests that a page of another website sends are refused, because
the tools run tests and write files.

**Not yet supported:** `/mcp` in a static build or `soroe preview` (serve the build's
[manifests](./manifests.md) to `@storybook/mcp` instead), and signing in to a composed catalog that needs
it: the tools give the address of its own MCP server.
