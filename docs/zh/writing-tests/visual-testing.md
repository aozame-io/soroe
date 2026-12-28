# 视觉测试

视觉测试用于发现功能测试会漏掉的外观变化：布局错乱、颜色错误、图标缺失。`soroe test --visual` 在 play 函数和无障碍检查之后为每个故事截图，并与
已批准的基准图逐像素比较。一切都在本地或你的 CI 中运行：不需要外部服务，也不需要额外的依赖（PNG 编解码和图像比较都是内置的）。

```sh
bunx soroe test --visual   # compare; a missing baseline is created locally and fails on CI
bunx soroe test -u         # accept the current look: rewrite the baselines, then commit them
```

故事在多个浏览器页面中同时运行，数量为 CPU 数减 1（与 Storybook 的 test-runner 相同；只有 2 个 CPU 时为 2）。可以用 `--maxWorkers <n>` 更改。

## 基准图 {#baselines}

基准图存放在 `__visual__/<platform>/<story id>.png`。字体和抗锯齿因操作系统而异，因此每个平台有自己的文件夹：请提交在与 CI 相同的操作系统上生成的
基准图。用 `soroe.config.ts` 中的 `visual.dir` 更改文件夹，或用 `--snapshots <dir>` 让单次运行使用其他位置。

故事还没有基准图时，由 `--missing` 决定如何处理：`write`（创建）、`fail` 或 `skip`。在 CI 中（设置了环境变量 `CI` 时）默认为 `fail`，其他情况默认为
`write`。

在运行了所有故事的情况下，不再由任何故事产生的基准图（故事已改名、模式已删除）会列为 `obsolete`。`-u` 会将其删除。

## 查看结果 {#reading-the-results}

出现差异时，`catalog-visual-report/index.html` 会显示基准图、新截图和差异图，旁边还有供机器读取的 `report.json`。在差异图中，变化的像素为红色，被
忽略的抗锯齿像素为黄色，被忽略的区域为蓝色。变化的范围较小时，还会显示放大后的该范围；展开“Slide between baseline and actual”，两张图会叠在一起，可以拖动分界线来比较。
在 GitHub Actions 中，差异表也会添加到任务摘要。用 `--report` 或 `visual.reportDir` 更改文件夹。

## 截取的范围 {#what-is-captured}

- 故事的内容及其周围 16 像素；`layout: 'fullscreen'` 的故事截取整个视口。这样，居中的小按钮不会淹没在大片空白中。设置 `cropToViewport: true` 则
  按原样截取视口。
- 故事渲染到自身元素之外的内容，例如 `<body>` 中的对话框或菜单（Portal），也会一并截取。
- 截图之前，会让动画和过渡播放完毕，隐藏文本光标，并等待字体和图片加载完成。
- 只要可见元素带有 `aria-busy="true"`，就表示故事仍在加载，截图会等待它，最多一秒。有意展示加载状态的故事在有了基准图之后不会再等待。
  数据需要更长时间时，请设置 `delay`。
- 与基准图逐字节相同的截图立即通过。否则会继续截图，直到连续两张相同，因此迟到的请求或 JavaScript 动画不会左右结果。始终无法静止的页面会失败，
  并附上相应说明。
- 抗锯齿像素（文字和图形的柔和边缘，会随亚像素变化而移动）不算作差异。`diffIncludeAntiAliasing: true` 会将其计入。
- 颜色可以略有不同（`threshold`，0.1），因为浏览器每次混合颜色的结果不完全相同。但如果细微的变化填满了 100 像素以上的区域，
  例如品牌色略有偏差的按钮，仍算作差异。自行设置 `threshold` 会关闭这第二项检查。

## 每个故事的设置 {#settings-per-story}

`parameters.visual`（写在故事、meta 或预览中）用于调整截图。`soroe.config.ts` 的 `visual` 选项用相同的键设置整个项目的默认值。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      // One screenshot per viewport (default 1024×768)
      viewports: [375, { width: 1280, height: 800 }],
      // Let colors differ this much, 0 to 1 (faint changes of whole areas pass too)
      threshold: 0.2,
      // Allow this many differing pixels (maxDiffPixelRatio for a share)
      maxDiffPixels: 10,
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const WithClock: Story = {
  args: { label: new Date().toLocaleTimeString() },
  // Paint over parts that change on every run, and wait a little longer
  parameters: { visual: { mask: ['button'], delay: 200 } },
};

// Not captured (the "!visual" tag does the same)
export const Animated: Story = { parameters: { visual: { disable: true } } };
```

| 键                        | 含义                                                                              |
| ------------------------- | --------------------------------------------------------------------------------- |
| `modes`                   | 每个模式用其 globals 截一张图（参见[模式](#modes)）                               |
| `viewports`               | 每个视口截一张图：宽度、`{ width, height }` 或 `'375x667'`                        |
| `threshold`               | 每个像素的颜色容差，0（完全一致）到 1。默认 `0.1`（对整片区域更严格）             |
| `maxDiffPixels`           | 仍算通过的差异像素数上限                                                          |
| `maxDiffPixelRatio`       | 仍算通过的差异像素比例上限，0 到 1                                                |
| `diffIncludeAntiAliasing` | 将抗锯齿像素计为差异。默认 `false`                                                |
| `mask`                    | 截图前要涂盖的 CSS 选择器                                                         |
| `ignoreSelectors`         | 比较时要排除其区域的 CSS 选择器（在图片中仍然可见）                               |
| `delay`                   | 截图前额外等待的毫秒数                                                            |
| `cropToViewport`          | 截取视口，而不是故事的内容                                                        |
| `prefersColorScheme`      | 模拟 `prefers-color-scheme`：`'light'`（默认）或 `'dark'`。每个模式也可以单独设置 |
| `prefersReducedMotion`    | 模拟 `prefers-reduced-motion`：`'reduce'` 或 `'no-preference'`                    |
| `forcedColors`            | 模拟 `forced-colors`：`'active'` 或 `'none'`                                      |
| `media`                   | 模拟 CSS 媒体类型：`'print'` 或 `'screen'`                                        |
| `disable`                 | `true` 跳过截图（故事仍会渲染、运行 play 并检查无障碍）                           |

`prefersColorScheme`、`prefersReducedMotion`、`forcedColors` 和 `media` 在故事渲染之后、截图之前应用：CSS 会随之变化，但渲染时读取 `matchMedia` 的代码不会。
在[模式](#modes)中，它们在故事渲染之前应用，因此两者都会随之变化。

两次截图之间视口发生变化时，故事内部由 JavaScript 测量的布局不会重新计算，而 CSS 媒体查询会重新计算。

## 模式 {#modes}

模式是渲染故事所用的一组 [globals](../essentials/toolbars-and-globals.md)：主题、区域设置、视口。每个模式都有自己的截图
`<story id>.<mode>.png`，故事也会为每个模式重新渲染（包括加载器和 play 函数）。写在预览或 meta 中的模式会被继承，并按名称合并，因此故事可以用
`disable: true` 关闭其中一个。

```tsx file=src/components/Button.stories.tsx project=modes
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        // viewport: a key of parameters.viewport.options, '375x667', a width or { width, height }
        'dark mobile': { theme: 'dark', viewport: 'mobile1' },
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Only the light and dark screenshots for this one
export const Secondary: Story = {
  parameters: { visual: { modes: { 'dark mobile': { disable: true } } } },
};
```

模式中的 `prefersColorScheme: 'dark'` 不是 global：浏览器本身会报告深色配色，适用于跟随系统设置的组件（`prefers-color-scheme`
媒体查询或 `matchMedia`）。

不截图时模式也有效：`soroe test` 会在每个模式中运行 play 函数和[无障碍检查](./accessibility-testing.md#dark-mode-themes-and-languages)。

故事有模式时不使用 `viewports`，请改为在模式中设置 `viewport`。与工具栏一样，故事自身的 `globals` 优先于模式的。

## 固定的数据：`isVisualTest()` {#stable-data-isvisualtest}

`soroe test --visual` 渲染故事期间，`isVisualTest()` 为 `true`。可以用它替换每次运行都会变化的数据。

```ts file=src/clock.ts
import { isVisualTest } from '@soroe/soroe';

export const now = (): Date => (isVisualTest() ? new Date('2026-01-01T09:00:00Z') : new Date());
```

## 从 Chromatic 迁移 {#coming-from-chromatic}

为 Chromatic 编写的故事可以继续使用：`parameters.chromatic` 也会被读取，优先级低于 `parameters.visual`。`modes`、`delay`、`diffThreshold`（等同于
`threshold`）、`diffIncludeAntiAliasing`、`disableSnapshot`（等同于 `disable`）、`ignoreSelectors`、`cropToViewport`、`prefersReducedMotion`、
`forcedColors`、`media` 和 `viewports` 含义相同。`isChromatic()` 对应 `isVisualTest()`，TurboSnap 对应
[`--changed`](./in-ci.md#only-what-changed)。没有对应功能的有：托管的审查和批准界面，以及 Chrome 以外的浏览器。在这里，提交基准图就表示批准。

## 改为与基础分支比较 {#comparing-against-the-base-branch-instead}

外观每次有意改变时，都需要更新已提交的基准图。另一种做法是在同一台机器上把每个 pull request 与其基础分支比较：把基础分支检出到第二个
worktree，用 `test -u --snapshots <tmp>` 截图，然后在 pull request 上运行 `test --visual --snapshots <tmp> --missing skip`。两组截图来自相同的操作系统和字体，
因此只会显示真正的变化。由于有意的改动看起来与回归问题一样，请只报告差异，而不要让任务失败。

同样的做法也可以在自己的机器上使用，用来查看尚未提交的改动让外观发生了什么变化。不需要事先截图，也不会提交任何东西：

```sh
git worktree add --detach /tmp/base HEAD
ln -s "$PWD/node_modules" /tmp/base/node_modules
(cd /tmp/base && bunx soroe test -u --snapshots /tmp/base-shots)
bunx soroe test --visual --snapshots /tmp/base-shots
git worktree remove --force /tmp/base
```

第二次运行会把外观不同的故事列为 `changed`，把最后一次提交中没有的故事列为 `new`。图片在[报告](#reading-the-results)中。请在仓库的根目录运行；
目录在子文件夹中时，请 `cd` 到 `/tmp/base` 的同一个子文件夹，并把该文件夹的 `node_modules` 也链接过去。比较分支时，把 `HEAD` 换成它的基础分支
（`origin/main`）。

## 在每台机器上得到相同的像素 {#same-pixels-on-every-machine}

在不同操作系统上，或安装了不同字体时，生成的截图会略有差异。要让基准图在任何地方都一致，请在同一个容器中生成和检查，例如自带 Chromium 和字体的
官方 Playwright 镜像：

```sh
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.66.1-noble \
  sh -c 'npx soroe test --visual --browser "$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1)"'
```

<!-- translated from: f00b683cf9c1 -->
