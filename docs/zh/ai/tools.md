# 代理工具

_0.0.2 之后新增（[更新内容](../whats-new.md)）。_

`soroe tools` 在命令行中向 AI 编程代理提供目录的组件文档。它的工具、参数和输出与 Storybook 11 的 `storybook tools` 相同，因此为其中一个编写的代理说明也适用于
另一个。

```sh
bunx soroe tools docs list                                    # every component and docs page, with its id
bunx soroe tools docs show --id components-button             # props and story code of one entry
bunx soroe tools docs show-story --storyId components-button--primary   # the code of one story
bunx soroe tools test run --changed                           # test the stories your changes affect
```

这些工具直接读取你的故事（与[清单](./manifests.md)的数据相同），因此无需运行开发服务器。例外是与 `bunx soroe dev` 通信的 `stories preview` 和 `review create`。
`test run` 会像 [`soroe test`](../writing-tests/index.md) 一样构建目录，并在无头 Chrome 中渲染故事。

## 测试故事 {#testing-stories}

`test run` 直接以文件名接收故事文件，并输出代理可以据此行动的 Markdown：通过的故事、每个失败的故事及其错误和错误所在的文件行、无障碍违规（使用 `@soroe/addon-a11y` 时）、
故事写到控制台的警告和错误，以及结果。当组件测试失败、设置了 `parameters.a11y.test: 'error'` 的无障碍检查失败，或你指定的故事不存在时，以代码 1 退出。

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

与开发服务器一样，故事使用 React 等库的开发版代码运行，因此库对错误用法的警告也会显示在这里，例如缺少 `key`，或元素不认识的 prop。`soroe test` 则使用构建所发布的生产版
代码。两者都不检查类型，请另外运行类型检查。

## 工具 {#tools}

| 工具                        | 参数                                                                                   | 输出                                                                                                                                                                                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs list`                 | `--withStoryIds true` 可同时列出每个组件的故事                                         | 所有组件（带摘要和 `subcomponents` 的名称）和文档页，以及其他工具所用的 id                                                                                                                                                                                      |
| `docs show`                 | `--id <id>`（必填）                                                                    | 组件的说明、JSDoc 标签、以 TypeScript 接口形式表示的 props、各个 [`subcomponents`](../writing-stories/stories-for-multiple-components.md#subcomponents) 的同类信息、前 3 个故事及其代码、其他故事的 id，以及所关联的文档页。对于文档页的 id，则为该页面的源代码 |
| `stories find-by-component` | `--componentPaths '["src/Button.tsx"]'`（必填）、`--maxDistance <n>`（默认 3）         | 渲染各文件的故事，按导入距离排列：0 = 故事文件本身，1 = 故事文件导入了它，2 及以上 = 经由其他文件。barrel 文件（`Button/index.ts`）与其组件（`Button/Button.tsx`）互相视为等同                                                                                  |
| `stories preview`           | `--stories '[{"storyId":"…","props":{…},"globals":{…}}]'`（必填）                      | 指向正在运行的开发服务器中各故事的链接，URL 中带有 args 和 globals。需要 `bunx soroe dev`（其他端口用 `-p`）                                                                                                                                                    |
| `stories changed`           | `--since <ref>` 可加上分支从该 ref 分出之后提交的内容                                  | 因 git 更改而成为新增、已修改或相关的故事，以及更改过的配置文件和没有任何故事涉及的已更改文件                                                                                                                                                                   |
| `docs show-story`           | `--storyId <id>`，或 `--componentId <id> --storyName <name>`                           | 单个故事的代码，以及组件的导入                                                                                                                                                                                                                                  |
| `test run`                  | 故事文件（直接写文件名或用 `--files`）、`--stories`、`--changed [ref]`、`--a11y false` | 如上所述的故事测试结果和无障碍违规                                                                                                                                                                                                                              |
| `review create`             | `--title`、`--description`、`--collections`、`--changedFiles`（均为必填）              | 在开发服务器的审查页面上放置一份审查（见下文），并输出代理在回答末尾应写的内容                                                                                                                                                                                  |

id 不存在时，会输出最接近的 id，并以代码 1 退出。传入子组件的名称（`list-item`）时，会指向记载它的组件。

## 审查更改 {#reviewing-a-change}

`review create` 会在开发服务器的审查页面（`?path=/review/`）上放置一份精选的审查：若干组故事，每组带有标题和重要原因，并显示为实时预览。代理会在做出视觉更改
之后（从 `stories changed` 开始），或在你要求查看某些故事时调用它，并在回答末尾附上该页面的链接。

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

在页面上点击故事会打开它，并显示一个栏，用于逐个查看、返回或退出审查。开发服务器把审查保存在内存中：有更新的审查时会显示**更新**横幅，点击后才会显示新
审查；如果审查之后文件有变化，会提示它可能已过时，并提供可以复制的提示词用来重新生成。不是索引中故事的 id（文档页，或猜测的 id）会被拒绝，并且不做任何更改。

## 检查故事 {#inspecting-a-story}

`inspect` 工具是 soroe 独有的（Storybook 没有这类工具）。每个工具都像 `soroe test` 一样在无头 Chrome 中渲染一个故事（包括加载器和 `play`），并显示结果，这样代理
无需有人查看屏幕也能检查自己的工作：

| 工具                 | 输出                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `inspect dom`        | 故事放到页面上的 HTML，带缩进（表单字段显示当前的值）                                        |
| `inspect a11y-tree`  | 无障碍树：角色、名称和状态（`- textbox "Email" [invalid]`），即 `getByRole` 查询所看到的内容 |
| `inspect screenshot` | 故事区域的 PNG，保存到 `--path`（或临时文件夹）；通过 MCP 则返回图片本身                     |

三者都接受 `--storyId`（必填），还可以用 `--args '{"disabled":true}'` 和 `--globals '{"theme":"dark"}'` 尝试其他状态而无需编写故事，以及用 `--viewport 375x667`
指定视口。每次调用都会先构建目录（小型目录约一秒）。

```sh
bunx soroe tools inspect a11y-tree --storyId patterns-loginform--invalid-submit
bunx soroe tools inspect screenshot --storyId components-button--primary --viewport 375x667
```

## 组合的目录 {#composed-catalogs}

如果目录[组合了其他目录](../sharing/composition.md)，`docs list` 会在各自的标题和 id 下列出它们；本目录为 `local`。`docs show` 和 `docs show-story` 用
`--storybookId <id>` 从其中一个目录读取（采用 Storybook 的名称，以便同样的说明可以通用）：

```sh
bunx soroe tools docs show --id button --storybookId design
```

不指定时读取 `local`。如果某个 id 在 `local` 中不存在，而恰好只有一个其他目录拥有它，则会从那里显示，并附上说明。这些工具读取其他目录所发布的
[清单](./manifests.md)，因此对于构建时没有清单或需要登录的目录，会显示其名称和原因。

## 选项 {#options}

| 选项                      | 作用                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `--cwd <path>`            | 目录所在的项目文件夹（默认为当前文件夹）                                                       |
| `-c, --config-dir <path>` | 项目文件夹内存放配置的文件夹（[CLI](../api/cli.md#a-config-folder)）                           |
| `-p, --port <number>`     | 正在运行的开发服务器的端口，用于 `stories preview` 和 `review create`（默认为配置中的 `port`） |
| `--input <object>`        | 以一个 JSON 对象传入工具的参数；`--key value` 形式的标志会覆盖它                               |
| `--json`                  | 以 JSON 而不是 Markdown 输出结果数据                                                           |
| `-o, --output <path>`     | 把结果写入文件，而不是标准输出                                                                 |
| `-h, --help`              | 列出工具；指定工具时，显示其说明和参数                                                         |

标志的值如果能解析为 JSON，就按 JSON 读取（`--withStoryIds true` 为布尔值），但接受字符串的参数除外（`--id 123` 是 id `"123"`）。

开发服务器的 [MCP 端点](./mcp.md)也有相同的工具。[代理技能](./skills.md)会告诉代理何时运行这些工具。

**与 Storybook 的区别**：没有 `--attach` 选项，工具始终自己读取项目（`--port` 只说明开发服务器在哪里运行）。`stories` 工具跟踪故事文件的静态导入（由 soroe 读取，
无需开发服务器），而 Storybook 使用 Vite 的模块图。审查保存在开发服务器的内存中，因此重新启动 `soroe dev` 会将其清除。`docs list` 会列出每个组件的子组件名称，而 Storybook 只在 `docs show` 中显示它们。`test run` 用 soroe 自己的运行器（无头
Chrome）而不是 Vitest 运行故事，因此没有覆盖率摘要和未处理错误的部分，但会输出控制台的内容；其无障碍违规显示 axe 的 `help` 文本和违规的影响程度，不包含每个元素的消息。

<!-- translated from: 3b5c5802b456 -->
