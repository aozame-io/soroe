# Agent skills

_Added after 0.0.2 ([what's new](../whats-new.md))._

Skills tell AI coding agents how to work with your catalog: look up the components to reuse, write
stories the way this project does, run the story tests and show a review of a change. Soroe serves
the same skills as Storybook 11 (`component-docs`, `write-stories`, `test-stories`, `ui-review`,
`setup`), written for soroe's commands.

## Install them

```sh
bunx soroe skills install
```

This writes:

- `.claude/skills/<id>/SKILL.md` (Claude Code) and `.agents/skills/<id>/SKILL.md` (other agents) for
  each skill. A SKILL.md only tells the agent to run `bunx soroe skills <id>`, so the instructions
  stay current when you upgrade soroe.
- A section in `AGENTS.md` between `<!-- BEGIN:soroe-skills -->` and `<!-- END:soroe-skills -->`
  that tells agents to use the skills for every UI change (and `setup` for a first setup). When `CLAUDE.md` exists and does not
  import `AGENTS.md` (`@AGENTS.md`), the section goes there too.

Run it again after an upgrade: it updates the section in place and reports when nothing changed.
To keep your own edits to the section, remove the two markers; to opt out, remove the section.

## Print a skill

```sh
bunx soroe skills                  # the skills, one line each
bunx soroe skills write-stories    # one skill, for this project
bunx soroe skills --all            # every skill
bunx soroe skills ui-review --mcp  # naming the dev server's MCP tools instead of commands
```

The skills are written for the project in `--cwd` (default: the current directory; `--config-dir` as
in the [CLI](../api/cli.md#a-config-folder)):
`write-stories` names its preview file, uses CSF Factories when the preview calls `definePreview`,
plain `Meta` / `StoryObj` types in TypeScript, and MSW's `beforeEach({ msw })` only when
the project has the [msw addon](../writing-stories/mocking-data-and-modules/mocking-network-requests.md); `setup` starts with a table of the project (renderer,
preview file, language, package manager from the nearest lockfile, addons). With `--mcp`, the
skills name the tools of the dev server's [MCP endpoint](./mcp.md) (`docs-show`, `review-create`)
instead of `bunx soroe tools` commands, for agents that use MCP instead of a shell.

| Skill            | What it tells the agent                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `component-docs` | Run the [agent tools](./tools.md) (`docs list`, `docs show`) before using or adding a component                                |
| `write-stories`  | Imports, one story per state, `play` functions, network and module mocks                                                       |
| `test-stories`   | Run `soroe tools test run`, and how to read and fix what fails, accessibility included                                         |
| `ui-review`      | Find the stories a change reaches (`stories changed`) and show them with `review create`                                       |
| `setup`          | Set up the shared preview, mocks and themes for the project's real components, write the first stories, test them in one batch |

**Differs from Storybook:** Storybook installs its skills from the `storybookjs/skills` repository
with the `skills` package; soroe writes them itself. `setup` checks its stories with
`soroe tools test run` instead of adding the Vitest addon, and links no online docs.
