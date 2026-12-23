# Agent tools

_Added after 0.0.2 ([what's new](../whats-new.md))._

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
server needs to run, except `stories preview` and `review create`, which talk to `bunx soroe dev`. `test run` builds the catalog and renders the stories in headless Chrome, like
[`soroe test`](../writing-tests/index.md).

## Testing stories

`test run` takes story files as bare words, and prints Markdown that an agent can act on: the
passing stories, each failing story with its error and the lines of your files it came from, the
accessibility violations (with `@soroe/addon-a11y`), the warnings and errors that stories wrote to the
console, and a result. It exits with code 1 when a component test or an accessibility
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

at src/components/Button.stories.tsx:24

## Console Output

- **error** in components-button--danger:
  Each child in a list should have a unique "key" prop.

## Result

1 story file matches `Button`: selected 2 stories.
Failed: 1 component test failed.
Accessibility: 1 story checked, no violations. Stories with a failing component test get no accessibility result.
Console output does not fail a story, but often shows a mistake: check the messages your change caused.
```

The stories run with the development code of React and other libraries, as in the dev server, so their
warnings about mistakes show up here: a missing `key`, or a prop that the element does not know.
`soroe test` runs the production code that a build publishes. Neither checks types: run your type check
too.

## Tools

| Tool                        | Arguments                                                                             | Prints                                                                                                                                                                                                                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs list`                 | `--withStoryIds true` to list each component's stories too                            | Every component (with its summary and the names of its `subcomponents`) and docs page, with the ids the other tools take                                                                                                                                                                                            |
| `docs show`                 | `--id <id>` (required)                                                                | A component's description, JSDoc tags, props as a TypeScript interface, the same for each of its [`subcomponents`](../writing-stories/stories-for-multiple-components.md#subcomponents), and its first 3 stories with code; the other stories by id; its attached docs pages. For a docs page id, the page's source |
| `stories find-by-component` | `--componentPaths '["src/Button.tsx"]'` (required), `--maxDistance <n>` (default 3)   | The stories that render each file, by import distance: 0 = the story file itself, 1 = a story file imports it, 2 and more = through other files. A barrel (`Button/index.ts`) stands for its component (`Button/Button.tsx`) and the other way round                                                                |
| `stories preview`           | `--stories '[{"storyId":"…","props":{…},"globals":{…}}]'` (required)                  | Links to the stories in the running dev server, with the args and globals in the URL. Needs `bunx soroe dev` (`-p` for another port)                                                                                                                                                                                |
| `stories changed`           | `--since <ref>` to add what the branch committed since it forked from that ref        | The stories that git changes make new, modified or related, plus changed config files and changed files no story reaches                                                                                                                                                                                            |
| `docs show-story`           | `--storyId <id>`, or `--componentId <id> --storyName <name>`                          | The code of one story, with the component's import                                                                                                                                                                                                                                                                  |
| `test run`                  | Story files (bare words or `--files`), `--stories`, `--changed [ref]`, `--a11y false` | The stories' test results and accessibility violations, as above                                                                                                                                                                                                                                                    |
| `review create`             | `--title`, `--description`, `--collections`, `--changedFiles` (all required)          | Puts a review on the dev server's review page, see below, and the lines the agent ends its answer with                                                                                                                                                                                                              |

An id that does not exist prints the closest ids and exits with code 1. The name of a subcomponent
(`list-item`) leads to the component it is documented with.

## Reviewing a change

`review create` puts a curated review on the dev server's review page (`?path=/review/`): groups of
stories, each with a title and why it matters, shown as live previews. An agent calls it after a
visual change (starting from `stories changed`) or when you ask to see some stories, and ends its
answer with a link to the page.

```sh
bunx soroe tools review create --input '{
  "title": "Primary button color",
  "description": "New **primary** color for `Button`.",
  "changedFiles": ["src/Button.tsx"],
  "collections": [
    { "title": "Buttons", "rationale": "The changed component.", "storyIds": ["components-button--primary"] }
  ]
}'
```

On the page, a click on a story opens it with a bar to step through the review, go back to it or
leave it. The dev server keeps the review in memory: a newer one waits behind an **Update** banner,
and one made before files changed says it may be stale, with a prompt to copy for a fresh one. A
story id that is not a story of the index (a docs page, or a guess) is refused, and nothing changes.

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

## Composed catalogs

When the catalog [composes others](../sharing/composition.md), `docs list` lists each one under its title
and id; this catalog is `local`. `docs show` and `docs show-story` take `--storybookId <id>` to read
from one of them (the name is Storybook's, for the same instructions to work):

```sh
bunx soroe tools docs show --id button --storybookId design
```

Without it they read `local`. An id that `local` lacks and exactly one other catalog has is shown from
there, with a note. The tools read the [manifests](./manifests.md) that the other catalog publishes, so
one built without them, or that needs a login, is named with the reason instead.

## Options

| Option                    | What it does                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `--cwd <path>`            | Project directory of the catalog (default: the current directory)                                        |
| `-c, --config-dir <path>` | Folder with the config, inside the project directory ([CLI](../api/cli.md#a-config-folder))              |
| `-p, --port <number>`     | Port of the running dev server, for `stories preview` and `review create` (default: the config's `port`) |
| `--input <object>`        | The tool's arguments as one JSON object; `--key value` flags override it                                 |
| `--json`                  | Prints the result's data as JSON instead of Markdown                                                     |
| `-o, --output <path>`     | Writes the result to a file instead of stdout                                                            |
| `-h, --help`              | Lists the tools, or with a tool, shows its description and arguments                                     |

Flag values are read as JSON when they parse (`--withStoryIds true` is a boolean), except for
arguments that take a string (`--id 123` is the id `"123"`).

The dev server's [MCP endpoint](./mcp.md) has the same tools. The [agent skills](./skills.md)
tell agents when to run these tools.

**Differs from Storybook:** there is no `--attach` option: the tools always read
the project themselves (`--port` only says where the dev server runs).
The `stories` tools follow the static imports of the
story files (read by soroe, no dev server needed) where Storybook asks Vite's module graph. The
review lives in the dev server's memory, so restarting `soroe dev` clears it.
`docs list` names each component's subcomponents; Storybook's shows them only in `docs show`.
`test run` runs the stories with soroe's own runner (headless Chrome) instead of Vitest, so it
has no coverage summary or unhandled-error section, it prints the console output, and its accessibility violations show axe's
`help` text and the violation's impact, without the per-element message.
