# How to test UIs

Every story is already a small test case: it sets a component up in one specific state. Soroe
turns stories into tests in a few ways, all built on the same stories, so you write the setup once.

| Test                                              | Checks                                                        |
| ------------------------------------------------- | ------------------------------------------------------------- |
| Render (smoke) test                               | The story renders without throwing                            |
| [Interaction tests](./interaction-testing.md)     | Behavior, through the story's play function and `.test()`s    |
| [Accessibility tests](./accessibility-testing.md) | axe-core rules on the rendered story                          |
| [Visual tests](./visual-testing.md)               | Screenshots compared pixel by pixel with approved baselines   |
| [Baseline checks](./baseline.md)                  | HTML and CSS features that browsers do not support widely yet |

[Test coverage](./test-coverage.md) shows which of your code the stories ran.

## Where tests run

- **In the catalog**, while you work: the Interactions and Accessibility panels show the results of the
  selected story, and the [testing widget](#the-testing-widget) in the sidebar runs the tests of all
  stories.
- **`soroe test`**: builds the catalog and runs every story in headless Chrome, with play
  functions, `.test()`s, a11y checks and optionally screenshots. This is the command for CI
  ([Testing in CI](./in-ci.md)).
- **Vitest or bun test**: each story becomes a test case in your existing unit-test run
  ([Vitest and bun test](./integrations/vitest.md)).
- **Your own tests**: import stories into any test with [portable stories](./integrations/stories-in-unit-tests.md).
- **Playwright**: tests that you already have can open a story, also in Safari's engine and Firefox
  ([Stories in end-to-end tests](./integrations/stories-in-end-to-end-tests.md)).

Stories tagged `!test` are left out everywhere. A failed story is reported with its error and the lines of
your files it came from (`at src/components/Button.tsx:12`).

**Differs from Storybook:** `soroe test` also fails a story that renders nothing (no element or
text in the story root and nothing added to `<body>`, such as a portal), even without an error. This
catches a renderer that silently draws nothing. A story whose play function passed is not checked:
the play may have emptied the page itself (a dialog it closed, a redirect). Tag a story that is empty
on purpose with `!test`.

## The testing widget

![The testing widget at the bottom of the sidebar after a run: 62 tests ran, coverage is 99 percent and accessibility has one warning; every component in the sidebar has a green check](../images/test-widget.webp)

In the dev server, the widget at the bottom of the sidebar runs your tests without leaving the
catalog. It works like the one of Storybook's Vitest addon, but needs no Vitest and no setup: it
does what `soroe test` does, in headless Chrome and in a process of its own, but with the development code
of React and other libraries, as the dev server.

- **Run tests** tests every story. The sidebar then shows a mark on each story, and the widget
  counts the errors and warnings. Click a count to show only those stories, and the bin to clear
  the results.
- The arrow opens the settings. **Coverage** measures which code the stories ran and links a
  [report](./test-coverage.md#in-the-catalog), and **Accessibility** (with
  [`@soroe/addon-a11y`](./accessibility-testing.md)) also checks every story with axe-core. The
  settings stay after a restart.
- The dot next to each of them shows its result, and opens the first story with a problem.
- The eye turns on **watch mode**: when you save a file, the tests of the stories that import it run
  by themselves. A change to the preview file or something it imports runs all of them.
- The stop button ends a run after its first result.

To test only some stories, open the ⋯ menu of a story, component or folder in the sidebar and start
the run there. Runs that an [AI agent](../ai/mcp.md) starts through `/mcp` show up in the widget too.

If the tests cannot run at all, for example because the build fails or Chrome is missing, the widget
says so, and **View full error** shows why. Set `BUN_CHROME_PATH` when Chrome is not found
([Testing in CI](./in-ci.md)).
