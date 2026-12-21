# How to test UIs

Every story is already a small test case: it sets a component up in one specific state. web-catalog
turns stories into tests in a few ways, all built on the same stories, so you write the setup once.

| Test                                              | Checks                                                      |
| ------------------------------------------------- | ----------------------------------------------------------- |
| Render (smoke) test                               | The story renders without throwing                          |
| [Interaction tests](./interaction-testing.md)     | Behavior, through the story's play function and `.test()`s  |
| [Accessibility tests](./accessibility-testing.md) | axe-core rules on the rendered story                        |
| [Visual tests](./visual-testing.md)               | Screenshots compared pixel by pixel with approved baselines |

## Where tests run

- **In the catalog**, while you work: the Interactions and Accessibility panels show the results of the
  selected story.
- **`web-catalog test`**: builds the catalog and runs every story in headless Chrome, with play
  functions, `.test()`s, a11y checks and optionally screenshots. This is the command for CI
  ([Testing in CI](./in-ci.md)).
- **Vitest or bun test**: each story becomes a test case in your existing unit-test run
  ([Vitest and bun test](./integrations/vitest.md)).
- **Your own tests**: import stories into any test with [portable stories](./integrations/stories-in-unit-tests.md).

Stories tagged `!test` are left out everywhere.

**Differs from Storybook:** `web-catalog test` also fails a story that renders nothing (no element or
text in the story root and nothing added to `<body>`, such as a portal), even without an error. This
catches a renderer that silently draws nothing. Tag a story that is empty on purpose with `!test`.

## Not yet supported

- Code coverage for stories (Storybook's coverage addon and the test widget's coverage).
- A test widget in the sidebar that runs Vitest from the catalog. Run `web-catalog test` or Vitest from
  the terminal instead.
- Running Vitest once per `initialGlobals` combination (themes, viewports, locales).
