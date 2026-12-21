# Agent tools

`soroe tools` gives AI coding agents the component documentation of your catalog on the command
line. It has the same tools, arguments and output as Storybook 11's `storybook tools`, so agent
instructions written for one work with the other.

```sh
bunx soroe tools docs list                                    # every component and docs page, with its id
bunx soroe tools docs show --id components-button             # props and story code of one entry
bunx soroe tools docs show-story --storyId components-button--primary   # the code of one story
```

The tools read your stories directly (the same data as the [manifests](./manifests.md)), so no dev
server needs to run.

## Tools

| Tool                        | Arguments                                                                           | Prints                                                                                                                                                                                                                                               |
| --------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs list`                 | `--withStoryIds true` to list each component's stories too                          | Every component (with its summary) and docs page, with the ids the other tools take                                                                                                                                                                  |
| `docs show`                 | `--id <id>` (required)                                                              | A component's description, JSDoc tags, props as a TypeScript interface and its first 3 stories with code; the other stories by id; its attached docs pages. For a docs page id, the page's source                                                    |
| `stories find-by-component` | `--componentPaths '["src/Button.tsx"]'` (required), `--maxDistance <n>` (default 3) | The stories that render each file, by import distance: 0 = the story file itself, 1 = a story file imports it, 2 and more = through other files. A barrel (`Button/index.ts`) stands for its component (`Button/Button.tsx`) and the other way round |
| `stories changed`           | `--since <ref>` to add what the branch committed since it forked from that ref      | The stories that git changes make new, modified or related, plus changed config files and changed files no story reaches                                                                                                                             |
| `docs show-story`           | `--storyId <id>`, or `--componentId <id> --storyName <name>`                        | The code of one story, with the component's import                                                                                                                                                                                                   |

An id that does not exist prints the closest ids and exits with code 1.

## Options

| Option                | What it does                                                             |
| --------------------- | ------------------------------------------------------------------------ |
| `--cwd <path>`        | Project directory of the catalog (default: the current directory)        |
| `--input <object>`    | The tool's arguments as one JSON object; `--key value` flags override it |
| `--json`              | Prints the result's data as JSON instead of Markdown                     |
| `-o, --output <path>` | Writes the result to a file instead of stdout                            |
| `-h, --help`          | Lists the tools, or with a tool, shows its description and arguments     |

Flag values are read as JSON when they parse (`--withStoryIds true` is a boolean), except for
arguments that take a string (`--id 123` is the id `"123"`).

**Not yet supported:** `stories preview`, `test run` and `review create`. The dev server's [MCP endpoint](./mcp.md) has the
same tools. The [agent skills](./skills.md)
tell agents when to run these tools. Composed catalogs (`refs`) are not listed.

**Differs from Storybook:** there are no `--port`, `--attach` or `--config-dir` options: the tools
always read the project in `--cwd` themselves. The `stories` tools follow the static imports of the
story files (read by soroe, no dev server needed) where Storybook asks Vite's module graph; `stories
changed` does not print Storybook's closing note about reviews, which soroe does not have yet.
