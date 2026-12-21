# MCP server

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
| `docs-show`                 | `soroe tools docs show`                 | `id` (string, required)                                                                |
| `docs-show-story`           | `soroe tools docs show-story`           | `storyId`, or `componentId` and `storyName`                                            |
| `inspect-dom`               | `soroe tools inspect dom` (soroe only)  | `storyId` (string, required), `args`, `globals` (objects), `viewport` (string)         |
| `inspect-a11y-tree`         | `soroe tools inspect a11y-tree`         | the same                                                                               |
| `inspect-screenshot`        | `soroe tools inspect screenshot`        | the same, and `path` (string) to also save the PNG                                     |

`inspect-screenshot` answers with the image as MCP image content, next to the text.

`stories-preview` and `review-create` links point at the address the agent reached `/mcp` on.

The answers are the same text as the [agent tools](./tools.md) print, with tools named the MCP way
(`docs-show` instead of `bunx soroe tools docs show`); the docs tools answer the same as
`@storybook/mcp` for the same catalog. They read the catalog as it is: after you save a file, the next call sees the
change. `initialize` returns instructions that tell the agent to list the components first and to
use only documented props.

The endpoint speaks MCP's Streamable HTTP transport: JSON-RPC requests as `POST`, answered with JSON
(no server-sent events, no sessions).

**Not yet supported:** `/mcp` in a static build or `soroe preview` (serve the build's
[manifests](./manifests.md) to `@storybook/mcp` instead).
