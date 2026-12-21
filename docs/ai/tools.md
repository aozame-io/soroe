# Agent tools

`soroe tools` gives AI coding agents the component documentation of your catalog on the command
line. It has the same tools, arguments and output as Storybook 11's `storybook tools`, so agent
instructions written for one work with the other.

```sh
bunx soroe tools docs list                                    # every component and docs page, with its id
bunx soroe tools docs show --id components-button             # props and story code of one entry
bunx soroe tools docs show-story --storyId components-button--primary   # the code of one story
bunx soroe tools test run --changed                           # test the stories your changes affect
```

The tools read your stories directly (the same data as the [manifests](./manifests.md)), so no dev
server needs to run. `test run` builds the catalog and renders the stories in headless Chrome, like
[`soroe test`](../writing-tests/index.md).

## Testing stories

`test run` takes story files as bare words, and prints Markdown that an agent can act on: the
passing stories, each failing story with its error, the accessibility violations (with
`@soroe/addon-a11y`) and a result. It exits with code 1 when a component test or an accessibility
check with `parameters.a11y.test: 'error'` fails, or when a story you named does not exist.

```sh
bunx soroe tools test run src/Button.stories.tsx       # story files whose path contains this
bunx soroe tools test run --changed                    # the story files of the changed stories
bunx soroe tools test run --changed main components/  # ...since this branch forked from main, in components/
bunx soroe tools test run --stories '[{"storyId":"components-button--primary"}]'
bunx soroe tools test run --a11y false                 # every story, without the accessibility part
```

```md
## Passing Stories

- components-button--primary

## Failing Stories

### components-button--danger

expected "Delete" to be in the document

## Result

1 story file matches `Button`: selected 2 stories.
Failed: 1 component test failed.
Accessibility: 1 story checked, no violations. Stories with a failing component test get no accessibility result.
```

## Tools

| Tool                        | Arguments                                                                             | Prints                                                                                                                                                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs list`                 | `--withStoryIds true` to list each component's stories too                            | Every component (with its summary) and docs page, with the ids the other tools take                                                                                                                                                                  |
| `docs show`                 | `--id <id>` (required)                                                                | A component's description, JSDoc tags, props as a TypeScript interface and its first 3 stories with code; the other stories by id; its attached docs pages. For a docs page id, the page's source                                                    |
| `stories find-by-component` | `--componentPaths '["src/Button.tsx"]'` (required), `--maxDistance <n>` (default 3)   | The stories that render each file, by import distance: 0 = the story file itself, 1 = a story file imports it, 2 and more = through other files. A barrel (`Button/index.ts`) stands for its component (`Button/Button.tsx`) and the other way round |
| `stories preview`           | `--stories '[{"storyId":"…","props":{…},"globals":{…}}]'` (required)                  | Links to the stories in the running dev server, with the args and globals in the URL. Needs `bunx soroe dev` (`-p` for another port)                                                                                                                 |
| `stories changed`           | `--since <ref>` to add what the branch committed since it forked from that ref        | The stories that git changes make new, modified or related, plus changed config files and changed files no story reaches                                                                                                                             |
| `docs show-story`           | `--storyId <id>`, or `--componentId <id> --storyName <name>`                          | The code of one story, with the component's import                                                                                                                                                                                                   |
| `test run`                  | Story files (bare words or `--files`), `--stories`, `--changed [ref]`, `--a11y false` | The stories' test results and accessibility violations, as above                                                                                                                                                                                     |

An id that does not exist prints the closest ids and exits with code 1.

## Inspecting a story

The `inspect` tools are soroe's own (Storybook has no such tools). Each renders one story in
headless Chrome, as `soroe test` does (loaders and `play` included), and shows what came out, so an
agent can check its work without a person looking at the screen:

| Tool                 | Prints                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `inspect dom`        | The HTML the story put on the page, indented (form fields show what they hold now)                             |
| `inspect a11y-tree`  | The accessibility tree: roles, names and states (`- textbox "Email" [invalid]`), as `getByRole` queries see it |
| `inspect screenshot` | A PNG of the story's box, saved to `--path` (or a temporary folder); over MCP the image itself                 |

All three take `--storyId` (required), and optionally `--args '{"disabled":true}'` and
`--globals '{"theme":"dark"}'` to try another state without writing a story, and `--viewport 375x667`.
Each call builds the catalog first (about a second for a small catalog).

```sh
bunx soroe tools inspect a11y-tree --storyId patterns-loginform--invalid-submit
bunx soroe tools inspect screenshot --storyId components-button--primary --viewport 375x667
```

## Options

| Option                | What it does                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------ |
| `--cwd <path>`        | Project directory of the catalog (default: the current directory)                          |
| `-p, --port <number>` | Port of the running dev server, for `stories preview` links (default: the config's `port`) |
| `--input <object>`    | The tool's arguments as one JSON object; `--key value` flags override it                   |
| `--json`              | Prints the result's data as JSON instead of Markdown                                       |
| `-o, --output <path>` | Writes the result to a file instead of stdout                                              |
| `-h, --help`          | Lists the tools, or with a tool, shows its description and arguments                       |

Flag values are read as JSON when they parse (`--withStoryIds true` is a boolean), except for
arguments that take a string (`--id 123` is the id `"123"`).

**Not yet supported:** `review create`. The dev server's [MCP endpoint](./mcp.md) has the
same tools. The [agent skills](./skills.md)
tell agents when to run these tools. Composed catalogs (`refs`) are not listed.

**Differs from Storybook:** there are no `--attach` or `--config-dir` options: the tools
always read the project in `--cwd` themselves (`--port` only says where the dev server runs).
`stories preview` does not add Storybook's note about reviews. The `stories` tools follow the static imports of the
story files (read by soroe, no dev server needed) where Storybook asks Vite's module graph; `stories
changed` does not print Storybook's closing note about reviews, which soroe does not have yet.
`test run` runs the stories with soroe's own runner (headless Chrome) instead of Vitest, so it
has no coverage summary or unhandled-error section, and its accessibility violations show axe's
`help` text and the violation's impact, without the per-element message.
