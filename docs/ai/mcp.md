# MCP server

_Added after 0.0.2 ([what's new](../whats-new.md))._

The dev server answers MCP (Model Context Protocol) requests at `/mcp`, like Storybook 11's
`@storybook/addon-mcp`. Agents that connect to it get the docs tools without running commands.
A catalog that is [built or published](#a-built-catalog) answers a smaller set of tools.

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

## A built catalog

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

A catalog that is already built can answer agents too, from the files it publishes alone (the
[manifests](./manifests.md), the story index and the search texts). Nothing reads your sources and no
browser runs, so the tools that need them (`test-run`, `inspect-*`, `review-create`, `stories-changed`,
`stories-find-by-component`) are not offered:

| Tool                                        | Answers                                                                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `docs-list`, `docs-show`, `docs-show-story` | The same as the dev server's, for the catalog as it was built                                                          |
| `docs-search` (Soroe only)                  | `query` (string, required), `limit` (integer): the components, props, stories and docs pages whose text has every word |
| `stories-preview`                           | `stories` (array of `{ storyId, props, globals }`): links to the stories in the published catalog                      |

There are three ways to reach it.

**From the agent's machine**, for a catalog on any static host (GitHub Pages and the like cannot answer
`POST` requests themselves). `soroe mcp` is an MCP server over stdio that fetches the catalog's files:

```sh
bunx soroe mcp https://ui.example.com/     # a published catalog, from its address alone
bunx soroe mcp catalog-static               # a build output on disk
claude mcp add catalog -- bunx soroe mcp https://ui.example.com/
```

It also reads a Storybook 11 build, which publishes the same manifests (without `docs-search`).
For a folder, `stories-preview` is left out, because there is no address to link to.
`soroe mcp` fetches only files under the address it was given and does not follow redirects, so give it
the catalog's final address.

**In `soroe preview`**, at `/mcp`, to try what a host will answer.

**On Cloudflare**, next to the published files, as a remote server that needs nothing on the agent's
machine:

```sh
bunx soroe build --mcp cloudflare
```

The build then also writes `_worker.js` (a function of about 12 KB compressed that answers `/mcp` and
reads the catalog's files), `_routes.json` (on Cloudflare Pages, only `/mcp` runs the function) and
`.assetsignore`. On Cloudflare Pages, deploy the folder as it is. For a Worker with static assets,
point the configuration at the script:

```jsonc
{
  "name": "ui-catalog",
  "main": "catalog-static/_worker.js",
  "compatibility_date": "2026-01-01",
  "assets": {
    "directory": "catalog-static",
    "binding": "ASSETS",
    "run_worker_first": ["/mcp"],
  },
}
```

Agents then connect to the address of the catalog:

```sh
claude mcp add --transport http catalog https://ui.example.com/mcp
```

The function reads only the entry a tool asks for (two files for a list, about four for a component). It
answers requests from any website, since the catalog is public and its tools only read. `soroe preview`
refuses pages of other websites, like the dev server.

## Protocol

The endpoint speaks MCP's Streamable HTTP transport: JSON-RPC requests as `POST`, answered with JSON
(no server-sent events, no sessions). Requests that a page of another website sends are refused, because
the tools run tests and write files.

**Not yet supported:** a function for hosts other than Cloudflare (use `soroe mcp` with the catalog's
address there, or give the [manifests](./manifests.md) to `@storybook/mcp`), the composed catalogs (`refs`)
of a built catalog, and signing in to a composed catalog that needs it: the tools give the address of its own
MCP server.
