# Docs fixture

The small React project (`package.fixture.json` becomes its `package.json`) every code sample in `docs/` is checked against (`mise run docs:check`).
The samples are written on top of a copy of this folder, so a sample can import `./Button` or
`../lib/session` without showing those files on every page.
