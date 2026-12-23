# 代理技能

_0.0.2 之后新增（[更新内容](../whats-new.md)）。_

技能（skill）告诉 AI 编程代理如何使用你的目录：查找可以重用的组件、按照本项目的方式编写故事、运行故事测试，并展示对更改的审查。Soroe 提供与 Storybook 11 相同
的技能（`component-docs`、`write-stories`、`test-stories`、`ui-review`、`setup`），内容针对 soroe 的命令编写。

## 安装技能 {#install-them}

```sh
bunx soroe skills install
```

该命令会写入：

- 每个技能的 `.claude/skills/<id>/SKILL.md`（Claude Code）和 `.agents/skills/<id>/SKILL.md`（其他代理）。SKILL.md 只告诉代理运行
  `bunx soroe skills <id>`，因此升级 soroe 后说明仍是最新的。
- `AGENTS.md` 中位于 `<!-- BEGIN:soroe-skills -->` 和 `<!-- END:soroe-skills -->` 之间的一节，告诉代理在每次更改 UI 时使用这些技能（首次设置时使用 `setup`）。
  如果存在 `CLAUDE.md`，且其中没有导入 `AGENTS.md`（`@AGENTS.md`），也会在那里写入这一节。

升级后请再次运行：它会就地更新该节，没有变化时也会告知。要保留自己对该节的修改，请删除两个标记；要停止使用，请删除该节。

## 输出技能 {#print-a-skill}

```sh
bunx soroe skills                  # the skills, one line each
bunx soroe skills write-stories    # one skill, for this project
bunx soroe skills --all            # every skill
bunx soroe skills ui-review --mcp  # naming the dev server's MCP tools instead of commands
```

技能内容针对 `--cwd` 中的项目编写（默认为当前目录；`--config-dir` 与 [CLI](../api/cli.md#a-config-folder) 相同）。`write-stories` 会指明项目的预览文件；预览
调用 `definePreview` 时使用 CSF Factories，使用 TypeScript 时采用普通的 `Meta` / `StoryObj` 类型；只有项目中有
[msw 插件](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)时，才会写入 MSW 的 `beforeEach({ msw })`。`setup` 以项目信息表开头（渲染器、
预览文件、语言、由最近的锁文件判断的包管理器、插件）。加上 `--mcp` 时，技能会使用开发服务器 [MCP 端点](./mcp.md)的工具名称（`docs-show`、`review-create`），
而不是 `bunx soroe tools` 命令，适用于使用 MCP 而不是 shell 的代理。

| 技能             | 告诉代理的内容                                                             |
| ---------------- | -------------------------------------------------------------------------- |
| `component-docs` | 在使用或添加组件之前运行[代理工具](./tools.md)（`docs list`、`docs show`） |
| `write-stories`  | 导入、每种状态一个故事、`play` 函数、网络和模块模拟                        |
| `test-stories`   | 运行 `soroe tools test run`，以及如何解读和修复失败，包括无障碍问题        |
| `ui-review`      | 查找更改所影响的故事（`stories changed`），并用 `review create` 展示       |
| `setup`          | 为项目的实际组件设置共用的预览、模拟和主题，编写最初的故事，并一次性测试   |

**与 Storybook 的区别**：Storybook 用 `skills` 包从 `storybookjs/skills` 仓库安装技能；Soroe 则自己写出。`setup` 用 `soroe tools test run` 检查故事，而不是添加
Vitest 插件，并且不链接在线文档。

<!-- translated from: b56623fc77ba -->
