# CLI

```text
soroe <command> [options]
```

用 `bunx soroe`、`npx soroe`、`pnpm exec soroe` 或 `yarn soroe` 运行。

| 命令                     | 作用                                                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dev`                    | 启动实时更新的开发服务器（默认命令）                                                                                                                               |
| `build`                  | 将静态目录构建到 `--out`（默认 `catalog-static`）                                                                                                                  |
| `preview`                | 提供构建后的目录，并带有托管时应使用的缓存响应头                                                                                                                   |
| `test [text]`            | 在无头 Chrome 中渲染所有故事，运行 play 函数和 a11y 检查；失败时以 1 退出。`text` 按故事 id 或标题筛选；没有匹配任何故事的 `text` 也以 1 退出                      |
| `index`                  | 将故事索引（`index.json`）输出到标准输出                                                                                                                           |
| `figma pull`             | 把故事中写到的 Figma 画框保存为静态文件夹中的 SVG 文件，供设计面板使用；`-o <dir>` 指定文件夹（[设计稿](../addons/bundled/design.md#frames-saved-in-the-catalog)） |
| `mcp <url \| folder>`    | 面向已发布或已构建目录的 stdio MCP 服务器（[MCP 服务器](../ai/mcp.md#a-built-catalog)）                                                                            |
| `skills [id]`            | 输出供 AI 代理使用的技能；`skills install` 会写入技能和 `AGENTS.md` 中的一节（[代理技能](../ai/skills.md)）                                                        |
| `tools [toolset] [tool]` | 供 AI 代理使用的工具：由故事生成的组件文档（[代理工具](../ai/tools.md)）                                                                                           |
| `init`                   | 写入配置、预览文件和一个示例故事                                                                                                                                   |
| `init addon [name]`      | 在 `addons/<name>/` 中写入一个本地插件                                                                                                                             |

| 选项                         | 适用于             | 含义                                                                                                                                                                                                                      |
| ---------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cwd <dir>`                | 全部               | 项目根目录（默认为当前文件夹）                                                                                                                                                                                            |
| `-c, --config-dir <dir>`     | 除 `init` 外全部   | 存放 `soroe.config.*`、`preview.*` 和 `manager.*` 的文件夹（[见下文](#a-config-folder)）                                                                                                                                  |
| `-p, --port <n>`             | `dev`、`preview`   | 端口（默认 6006，或配置中的 `port`）                                                                                                                                                                                      |
| `--host <host>`              | `dev`、`preview`   | 监听的主机名（默认 `localhost`）。能访问它的其他机器可以做你能做的事（[安全](./main-config.md#security)）                                                                                                                 |
| `-o, --out <dir>`            | `build`、`preview` | 输出文件夹：`build` 写入、`preview` 提供的位置（默认 `catalog-static`，或配置中的 `outDir`）。`--output-dir` 相同。`build` 会拒绝包含项目本身、故事文件或 `staticDirs` 文件夹的文件夹，因为它会先清空输出文件夹           |
| `--renderer <name>`          | 全部               | 覆盖 `renderer`                                                                                                                                                                                                           |
| `--open`                     | `dev`、`preview`   | 打开浏览器                                                                                                                                                                                                                |
| `--initial-path <path>`      | `dev`、`preview`   | `--open` 首先显示的页面，例如 `/docs/intro--docs`                                                                                                                                                                         |
| `--exact-port`               | `dev`              | 端口被占用时失败（默认使用下一个空闲端口）                                                                                                                                                                                |
| `--https`                    | `dev`、`preview`   | 通过 HTTPS 提供服务，需配合 `--ssl-cert <file>` 和 `--ssl-key <file>`（以及 `--ssl-ca <file>`）                                                                                                                           |
| `--docs`                     | `dev`、`build`     | 侧边栏中只显示文档页（`docs.docsMode`）                                                                                                                                                                                   |
| `--preview-only`             | `dev`、`build`     | 只有画布，没有目录界面（[见下文](#preview-only)）                                                                                                                                                                         |
| `--compare <url>`            | `dev`、`build`     | 将故事与该地址的目录进行前后比较。以 `<title>=<url>` 的形式重复，可从[过去的多个时间点](../sharing/compare.md#several-points-in-the-past)中选择（[比较更改前后](../sharing/compare.md)）                                  |
| `--review <ref>`             | `build`            | 加上一个页面，列出自该 git ref 以来更改的故事。为每个 `--compare` 重复一次，可得到[各时间点的列表](../sharing/compare.md#what-changed-since-each-point)（[比较更改前后](../sharing/compare.md#the-stories-that-changed)） |
| `--mcp <host>`               | `build`            | 加上在该托管服务上回答 `/mcp` 的函数：`cloudflare`（[MCP 服务器](../ai/mcp.md#a-built-catalog)）                                                                                                                          |
| `--test`                     | `build`            | 省略文档页和 docgen，用于只运行测试的目录（配置中的 `build.test`）                                                                                                                                                        |
| `--check`                    | `build`            | 只检查目录能否构建，不写入输出（[见下文](#check-the-build)）                                                                                                                                                              |
| `--ci`                       | `dev`、`preview`   | CI 模式：从不打开浏览器                                                                                                                                                                                                   |
| `--smoke-test`               | `dev`              | 服务器启动后即退出：代码为 0，故事索引失败时为 1                                                                                                                                                                          |
| `--stats-json [dir]`         | `build`            | 将预览的 Bun 打包元文件写入 `preview-stats.json`（默认为输出文件夹）                                                                                                                                                      |
| `--loglevel <level>`         | 全部               | `trace`、`debug`、`info`（默认）、`warn`、`error` 或 `silent`。也可用配置中的 `logLevel`                                                                                                                                  |
| `--quiet`                    | 全部               | 只显示警告和错误（`--loglevel warn`）；`dev` 仍会输出其地址                                                                                                                                                               |
| `--debug`                    | 全部               | 输出更多信息（`--loglevel debug`）                                                                                                                                                                                        |
| `--browser <path>`           | `test`             | 要使用的 Chrome 或 Chromium（默认为 `BUN_CHROME_PATH` 或自动检测）                                                                                                                                                        |
| `--maxWorkers <n>`           | `test`             | 同时运行故事的浏览器页面数：填数字，或填 `50%` 这样的 CPU 数占比（默认为 CPU 数减 1；只有 2 个 CPU 时为 2）                                                                                                               |
| `--changed [ref]`            | `test`             | 只测试改动所涉及的故事（[只测试有变化的部分](../writing-tests/in-ci.md#only-what-changed)）                                                                                                                               |
| `--shard <part>/<parts>`     | `test`             | 只测试一部分故事，把运行分到多台机器（[分到多台机器](../writing-tests/in-ci.md#several-machines)）                                                                                                                        |
| `--visual`                   | `test`             | 同时将截图与基准图比较                                                                                                                                                                                                    |
| `-u, --update`               | `test`             | 将截图写为新的基准图（隐含 `--visual`）                                                                                                                                                                                   |
| `--snapshots <dir>`          | `test`             | 基准图文件夹，按指定路径原样使用                                                                                                                                                                                          |
| `--report <dir>`             | `test`             | 视觉测试报告文件夹（默认 `catalog-visual-report`）                                                                                                                                                                        |
| `--missing <mode>`           | `test`             | 尚无基准图时：`write`、`fail` 或 `skip`（在 CI 中默认为 `fail`，其他情况为 `write`）                                                                                                                                      |
| `--coverage`                 | `test`             | 写出覆盖率报告（[测试覆盖率](../writing-tests/test-coverage.md)）                                                                                                                                                         |
| `--coverage-directory <dir>` | `test`             | 覆盖率报告文件夹（默认 `coverage/storybook`）                                                                                                                                                                             |
| `-h, --help`                 |                    | 显示帮助                                                                                                                                                                                                                  |
| `-v, --version`              |                    | 显示版本                                                                                                                                                                                                                  |

## 环境变量 {#environment-variables}

| 变量                  | 含义                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `BUN_CHROME_PATH`     | `test` 使用的 Chrome                                                                                                                          |
| `CI`                  | 设置后，`test --visual` 在缺少基准图时失败                                                                                                    |
| `FIGMA_ACCESS_TOKEN`  | `figma pull` 读取画框时使用的 Figma 令牌（[设计稿](../addons/bundled/design.md#frames-saved-in-the-catalog)）                                 |
| `SOROE_BUN`           | 用于运行的 Bun 可执行文件（通过 npm、pnpm 或 Yarn 安装时）                                                                                    |
| `SOROE_CACHE_DIR`     | 存放所下载的 Bun 的位置（默认 `~/.cache/soroe`）                                                                                              |
| `SOROE_COMPILE_CACHE` | `off` 停止重用已编译的 Vue / Svelte / MDX 文件以及包组件的 docgen；`on` 在 CI 中也写出该 docgen（[CI 速度](../writing-tests/in-ci.md#speed)） |
| `SOROE_DEBUG`         | `1` 输出选用了哪个 Bun                                                                                                                        |
| `SOROE_GOOGLE_FONTS`  | `off` 使 `next/font/google` 不获取 Google Fonts（[Next.js](../get-started/frameworks/nextjs.md#fonts)）                                       |

## 配置文件夹 {#a-config-folder}

默认情况下，配置是项目根目录中的 `soroe.config.*`，预览文件和管理器文件位于 `.soroe/`。`--config-dir` 改为从同一个文件夹读取这三者，适用于拥有多个目录的项目：

```text
.catalogs/
  marketing/   soroe.config.ts  preview.ts
  product/     soroe.config.ts  preview.ts  manager.ts
```

```sh
bunx soroe dev --config-dir .catalogs/product
```

该文件夹相对于项目根目录（`--cwd`），多个目录可以同时运行。**与 Storybook 的区别**：配置中的路径（`stories`、`staticDirs` 等）仍以项目根目录为起点，而不是配置
文件夹。`testAllStories` 和 `soroeTest` 通过 `configDir` 接收该文件夹。

## 仅预览 {#preview-only}

`--preview-only` 跳过目录界面。此时 `dev` 只提供 `iframe.html`，`iframe.html?navigator=true` 会在画布旁显示简单的故事列表；`--open` 会打开该页面。`build` 写出除
`index.html` 及其资源以外的所有内容，足以用于[嵌入的故事](../sharing/embed.md)和测试。

## 检查能否构建 {#check-the-build}

_0.0.3 之后新增（[更新内容](../whats-new.md)）。_

```sh
bunx soroe build --check
```

`--check` 运行与 `soroe build` 相同的构建，成功时以代码 0 退出，失败时显示错误并以代码 1 退出。它不写入输出，之前构建的输出文件夹也保持不变。
可以在 CI 中对每次更改运行它，只在需要文件的地方运行完整构建（[CI 示例](../writing-tests/in-ci.md#check-the-build)）。

凡是会让构建失败的问题，它都会报告失败：

- 配置中的错误
- 无法建立索引的故事文件，或 id 相同的故事
- 无法解析的导入，或模块没有导出的名称
- 故事、组件、样式表、MDX 页面或 manager 插件中的语法错误

它不会发现：

- 渲染时抛出异常的故事、失败的 play 函数和无障碍问题：请使用 `soroe test`
- 类型错误：请运行 `tsc`
- 只在写入时出现的问题，例如磁盘已满

`soroe test` 也会做这项检查，因此运行测试的 CI 任务不需要它。

它不省略任何构建步骤，所以耗时与普通构建差不多，省下的是输出。其他构建选项可以一起使用；`--stats-json` 需要指定文件夹。

## 与 Storybook 的区别 {#differs-from-storybook}

这里的 `-h` 表示帮助，而不是 `--host`。与 Storybook 11 一样，`--no-open` 会被接受但不起作用。用于升级或修复 Storybook 安装的命令（`upgrade`、`migrate`、
`automigrate`、`doctor`、`add`、`remove`、`info`）没有对应功能。

<!-- translated from: 58acac3aacab -->
