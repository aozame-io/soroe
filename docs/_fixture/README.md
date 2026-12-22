# Docs fixture

The small React project (`package.fixture.json` becomes its `package.json`) every code sample in `docs/` is checked against (`mise run docs:check`).
The samples are written on top of a copy of this folder, so a sample can import `./Button` or
`../lib/session` without showing those files on every page.

## Pages about Soroe UI (`docs/ui/`)

Two marks are read by the website only. On GitHub, the first is a plain code block and the second is invisible.

- `live` after `file=`: the example runs in the page, above its code. It is a `.tsx` file whose default export
  is a component without props. `live=320` keeps the example at least 320 pixels high, for a list or a dialog that
  opens over it. `mise run test:docs` renders each one and checks its accessibility
- `<!-- props: Button IconButton -->`: a table of the props of each component, made from the types and comments in
  `packages/ui/jsx`. Nothing is written by hand; an unknown name fails `mise run site:build`

The samples import `@soroe/ui` as it is packed for npm (`mise run pack:ui`), not the source.
