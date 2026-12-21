# Agent skills

Skills tell AI coding agents how to work with your catalog: look up the components to reuse, write
stories the way this project does, and run the story tests. Soroe serves the same skills as
Storybook 11 (`component-docs`, `write-stories`, `test-stories`), written for soroe's commands.

## Install them

```sh
bunx soroe skills install
```

This writes:

- `.claude/skills/<id>/SKILL.md` (Claude Code) and `.agents/skills/<id>/SKILL.md` (other agents) for
  each skill. A SKILL.md only tells the agent to run `bunx soroe skills <id>`, so the instructions
  stay current when you upgrade soroe.
- A section in `AGENTS.md` between `<!-- BEGIN:soroe-skills -->` and `<!-- END:soroe-skills -->`
  that tells agents to use the skills for every UI change. When `CLAUDE.md` exists and does not
  import `AGENTS.md` (`@AGENTS.md`), the section goes there too.

Run it again after an upgrade: it updates the section in place and reports when nothing changed.
To keep your own edits to the section, remove the two markers; to opt out, remove the section.

## Print a skill

```sh
bunx soroe skills                  # the skills, one line each
bunx soroe skills write-stories    # one skill, for this project
bunx soroe skills --all            # every skill
```

The skills are written for the project in `--cwd` (default: the current directory):
`write-stories` names its preview file, uses CSF Factories when the preview calls `definePreview`,
plain `Meta` / `StoryObj` types in TypeScript, and MSW's `beforeEach({ msw })` only when
`msw-storybook-addon` is a dependency.

| Skill            | What it tells the agent                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `component-docs` | Run the [agent tools](./tools.md) (`docs list`, `docs show`) before using or adding a component |
| `write-stories`  | Imports, one story per state, `play` functions, network and module mocks                        |
| `test-stories`   | Run `soroe test`, and how to read and fix what fails, accessibility included                    |

**Not yet supported:** Storybook's `ui-review` skill (it needs `review create`) and its `setup`
skill, and `--mcp` (skills that name MCP tools instead of commands).

**Differs from Storybook:** Storybook installs its skills from the `storybookjs/skills` repository
with the `skills` package; soroe writes them itself. `test-stories` runs `soroe test` instead of
`storybook tools test run`.
