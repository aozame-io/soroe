# 在 CI 中测试

`soroe test` 是面向整个目录的测试运行器。它构建目录，在无头 Chrome 中打开，并对每个故事进行渲染，运行其 play 函数和 `.test()`，然后执行无障碍
检查。每个故事输出一行，只要有故事失败，就以代码 1 退出。

```sh
bunx soroe test             # every story
bunx soroe test button      # only stories whose id or title contains "button"
bunx soroe test --visual    # also compare screenshots (see Visual tests)
```

Chrome 通过 `--browser <path>`、环境变量 `BUN_CHROME_PATH` 或 Bun 的自动检测找到。带有 `!test` 标签的故事会被跳过。

故事在多个浏览器页面中同时运行：与 Storybook 的 test-runner 一样，默认数量为 CPU 数减 1（只有 2 个 CPU 时为 2）。可以用 `--maxWorkers <n>` 设置（`--maxWorkers 1` 表示
逐个运行）。

没有可测试的故事时，`soroe test` 以代码 1 退出，以免 `stories` 写错了 CI 却仍然通过。对于还没有故事的包，请加上 `--passWithNoTests`。
`--shard` 的某一份或 `--changed` 没有选中故事时，不加也会成功。

## GitHub Actions {#github-actions}

```yaml
name: UI tests
on: [push, pull_request]
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe test
```

GitHub 的 Ubuntu 运行器已包含 Chrome。使用其他镜像时，请安装 Chrome 或 Chromium，并设置 `BUN_CHROME_PATH`。

## 只测试有变化的部分 {#only-what-changed}

在大型目录中，大多数改动只涉及少数故事。`--changed` 只运行这些故事，也可以与 `--visual` 一起使用：

```sh
bunx soroe test --changed               # stories that your uncommitted changes concern
bunx soroe test --changed origin/main   # also what the branch committed since it forked from main
```

只要故事直接导入了改动的文件，或通过组件、样式表和图片间接导入，就会运行。如果改动可能影响所有故事，则全部运行：配置文件、预览及其导入的内容、
本地插件、`package.json` 或锁文件、`tsconfig.json`、静态文件夹，以及项目中既不是代码、也没有被任何故事导入的文件（字体、JSON 等）。
输出会显示是哪个文件。

有两种情况无法发现：用运行时拼接的路径加载的文件，以及某个组件的全局样式影响到其他组件。因此请在拉取请求中使用 `--changed`，
在主分支上测试所有故事：

```yaml
name: UI tests
on:
  push: { branches: [main] }
  pull_request:
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 } # the history, to compare with the base branch
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - if: github.event_name == 'pull_request'
        run: bunx soroe test --changed "origin/$GITHUB_BASE_REF"
      - if: github.event_name == 'push'
        run: bunx soroe test
```

## 分到多台机器 {#several-machines}

有数千个故事的目录可以同时在多台机器上测试。`--shard <part>/<parts>` 只运行其中一部分故事，与 Vitest 和 Storybook 的 test-runner 中同名的标志相同：

```yaml
jobs:
  stories:
    runs-on: ubuntu-latest
    strategy:
      matrix: { part: [1, 2, 3, 4] }
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe test --shard ${{ matrix.part }}/4
```

每个故事恰好属于一个部分，各部分的故事数量最多相差一个。故事是依次轮流分配的，所以一个较重的组件的故事会分散到所有部分。过滤条件和 `--changed`
先选出故事，再把选出的故事分成几部分。如果有 1,260 个故事，19 秒的运行在四台机器上各为 6 秒。每台机器都要自己安装和构建，所以几秒就能测试完的目录不会变快。

每个部分只报告自己的故事：使用 `--visual` 时，一个部分不会报告没有故事使用的基准图；`--coverage` 只包含该部分运行过的内容。

## 检查能否构建 {#check-the-build}

每次更改只需运行其中一个命令：

| 命令                  | 检查能否构建 | 运行故事 | Chrome | 留下的文件 |
| --------------------- | ------------ | -------- | ------ | ---------- |
| `soroe test`          | 是           | 是       | 需要   | 无         |
| `soroe build --check` | 是           | 否       | 不需要 | 无         |
| `soroe build`         | 是           | 否       | 不需要 | 目录       |

`soroe test` 会先在临时文件夹中运行相同的构建，结束后将其删除。构建包括目录界面及其插件，因此凡是让 `--check` 失败的问题，也会让测试失败。

如果不是每次更改都运行 `soroe test`，至少应检查目录仍然能够构建。这不需要浏览器，也不会留下文件：

```yaml
name: Catalog
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe build --check
```

只在需要文件时才构建它们，例如[发布时](../sharing/publish.md#hosting)。
另请参阅[这项检查能发现和不能发现的问题](../api/cli.md#check-the-build)。

## 速度 {#speed}

CI 任务中最慢的部分通常是安装工具，而不是目录本身：小型目录的静态构建远不到一秒。有两种方法可以让安装保持快速：

- 使用 `oven-sh/setup-bun`（如上所示）。Soroe 使用 `PATH` 中的 Bun 运行。
- 如果任务环境中只有 Node.js，请缓存 Soroe 存放所下载的 Bun 的文件夹：

```yaml
- uses: actions/cache@v6
  with:
    path: ~/.cache/soroe
    key: soroe-bun-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('package-lock.json') }}
- run: npm ci
- run: npx soroe test
```

### Vue、Svelte 和 MDX：编译缓存 {#vue-svelte-and-mdx-the-compile-cache}

Soroe 把 `.vue`、`.svelte` 和 `.mdx` 文件的编译结果保存在 `node_modules/.cache/soroe/compile` 中（Storybook 的 webpack 构建器也同样使用
`node_modules/.cache`），只要该文件、它读取的文件以及锁文件都没有变化，就会重用。如果有 600 个 Vue 或 Svelte 故事，编译占构建时间的大部分：
在 4 核上，无缓存时 3–5 秒的构建会缩短到 0.5–1 秒。React、Preact、Lit、HTML 或 hono/jsx 的目录没有需要这样编译的内容，有无缓存构建时间都相同。
例外是使用 `next/font/google` 的 Next.js 目录：[字体样式表](../get-started/frameworks/nextjs.md#fonts)也保存在这里，不必重新获取。

在 React、Preact 和 hono/jsx 的目录中，故事从包（例如 `node_modules` 里的设计系统）导入的组件的 docgen 也保存在这里。使用保存的结果之前，
Soroe 会重新读取 docgen 读过的每个文件，重新查找它找过但没有找到的每个文件，并重新解析它的导入。只要有一处与之前不同，就重新读取该组件。
因此，无论包是升级了、打了补丁，还是在工作区里重新构建了，保存的结果都不会过时。如果有 190 个设计系统的组件，0.9 秒的构建会缩短到 0.6 秒。
第一次构建不会变快：写出文件会让它慢 5% 左右。不保留该文件夹的 CI 每次运行都要付出这个代价，所以设置了 `CI` 变量时，Soroe 会使用已有的文件，
只有设置 `SOROE_COMPILE_CACHE=on` 才写出文件。像下面这样缓存该文件夹时，请在构建步骤上设置它。如果故事导入的是项目自己的组件，就没有可保存的内容。

要在多次 CI 运行之间保留它，请缓存该文件夹：

```yaml
- uses: actions/cache@v6
  with:
    path: node_modules/.cache/soroe/compile
    key: soroe-compile-${{ github.sha }}
    restore-keys: soroe-compile-
- run: bunx soroe build
  env:
    SOROE_COMPILE_CACHE: 'on'
```

构建时会删除没有用到的条目，因此文件夹的大小始终相当于一次构建。设置 `SOROE_COMPILE_CACHE=off` 可以不使用缓存进行构建。

## 从 CI 发布目录 {#publishing-the-catalog-from-ci}

参见[发布](../sharing/publish.md)。

<!-- translated from: 73fb05dda6ce -->
