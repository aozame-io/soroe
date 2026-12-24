# Publish

```sh
bunx soroe build             # writes catalog-static/
bunx soroe build -o public/ui
bunx soroe preview           # serve the output locally to check it
```

The output runs from any static host and any sub-path:

```text
catalog-static/
├── index.html       the catalog UI
├── iframe.html      the preview (where stories render)
├── index.json       the story index (Storybook's v5 format)
├── soroe-search.json  the texts that the search looks in
├── manifests/       components and docs for AI agents (../ai/manifests.md)
├── services/        the details the manifests point to
└── assets/          every other file, with a content hash in its name
```

- Stories are split by file and loaded when opened. The accessibility checker (axe-core, about 680 KB)
  is a separate file loaded only when a check runs.
- JavaScript and CSS are minified and tree-shaken. No source maps are written.
- The same sources always produce the same file names, so `assets/` can be cached forever
  (`Cache-Control: public, max-age=31536000, immutable`). Serve `index.html`, `iframe.html`,
  `index.json`, `soroe-search.json`, `manifests/` and `services/` with `no-cache`. `soroe preview` uses
  exactly these headers.
- Compression (gzip, brotli) is left to the host.

## Hosting

Upload the folder to any static host: GitHub Pages, Netlify, Cloudflare Pages, S3 and the like. For
example, with GitHub Pages:

```yaml
name: Publish catalog
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe build
      - uses: actions/upload-pages-artifact@v3
        with: { path: catalog-static }
      - uses: actions/deploy-pages@v4
```

## Linking to stories

Every story and docs page has a stable URL: `?path=/story/<id>` and `?path=/docs/<id>`. Changed args and
globals are kept in the URL (`&args=…&globals=…`), and so is the sidebar's tag filter, so you can link
to exactly what you see. The "copy link" button in the toolbar (`⌥ ⇧ L`) copies it.
To show a title and a picture where you paste it, see [Links in other places](./links.md).

Other catalogs can include yours in their sidebar through [composition](./composition.md): `index.json`
is served for that.

AI agents can read a published catalog over MCP: with `soroe mcp <url>` on their machine, or with the function
that `soroe build --mcp cloudflare` adds to the output ([MCP server](../ai/mcp.md#a-built-catalog)).
