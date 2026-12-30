# 比较更改前后

_0.0.3 之后新增（[更新内容](../whats-new.md)）。_

在设计评审中，目录可以把每个故事更改前的样子与现在的样子放在一起显示。两边都是真实的故事，而不是图片：你可以点击、输入，也可以
调整大小。请提供更改前的同一个目录的地址，例如从 main 分支构建的目录：

![用滑块比较的横幅：左侧是更改前，右侧是更改后，上方是视图按钮](../../images/zh/compare.webp)

<video src="../../images/zh/compare.mp4" controls muted loop playsinline preload="metadata" aria-label="在横幅上拖动滑块，然后切换到“并排”和“差异”的视频"></video>

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: { url: 'https://design.example.com/main', title: 'main' },
});
```

也可以写成 `compare: 'https://…'`；没有 `title` 时，界面显示“更改前”。之后会出现两个用来打开和关闭比较的按钮：侧边栏顶部的
**比较模式**，以及每个故事的工具栏中的**比较更改前后**。比较打开时，两个按钮都会突出显示，故事上方的工具条会标明当前的视图。

## 三种视图 {#the-three-views}

![并排显示的同一横幅：左侧是更改前，右侧是更改后](../../images/zh/compare-side-by-side.webp)

- **滑块**：两个版本重叠显示。拖动分界线，或让它获得焦点后使用方向键（按住 Shift 步长更大，Home 和 End 移到两端）。
- **并排**：每个版本都保持整个画布的宽度，并缩小到一半显示，因此响应式布局与不比较时相同。对于小组件，请放大，或选择较小的视口：
  两个并排能放下时不会缩小。
- **差异**：相同的部分为黑色。稍有偏移，其后的内容都会亮起，因此请用它查找更改从哪里开始，而不要用它判断更改有多大。

选择同一行两端的**更改前**或**更改后**，则只显示该版本。

另一个版本会得到相同的 args、全局变量（主题、语言等）、视口和缩放比例，两边也会一起滚动。在地址中加上 `compare=slider`、
`compare=side` 或 `compare=diff` 会打开对应的视图，因此用**复制链接**就能让评审者看到与你完全相同的画面。

### 文档页面 {#docs-pages}

_0.1.0-beta.2 之后新增（[更新内容](../whats-new.md)）。_ 组件的文档页面也有同样的三种视图，因此说明、属性表和代码的更改会与故事一起显示。用 MDX 和 Markdown 编写的页面也可以这样比较；但在使用 `--review` 构建的目录中，这些页面改为显示[更改的行](#the-stories-that-changed)。

在使用 `--review` 构建的目录中，组件的文档页面多一种视图：**更改的行**以文本形式比较说明、属性的类型和默认值以及故事的代码，并用 **−** 和 **+** 标出。它读取两个目录的[清单](../ai/manifests.md)。故事文件在 `argTypes` 中设置的文字不在清单里，请用其他视图查看。

另一个源上的目录以英文和浅色显示其文档页面，因为它的地址无法携带你的界面语言和配色。要比较文档页面，请从同一个源提供两个目录。

## 过去的多个时间点 {#several-points-in-the-past}

_在 0.0.5 之后添加（[新增内容](../whats-new.md)）。_

要查看自某个版本或某次提交以来的变化，可以给 `compare` 一个列表。每一项是过去的一个目录：

```ts file=soroe.config.ts project=points
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: [
    { url: 'https://design.example.com/main', title: 'main' },
    { url: 'https://design.example.com/v2.0', title: 'v2.0' },
    { url: 'https://design.example.com/v1.0', title: 'v1.0' },
  ],
});
```

比较从第一项开始。**更改前**旁边的列表可以换成另一项；视图、args 和滚动位置保持不变。地址中的 `compareWith=`
记下所选的一项，因此复制的链接会打开同一个时间点。地址中的名称由标题生成：`v2.0` 变为 `compareWith=v2-0`。

在命令行中，重复 `--compare`，并把标题写在地址之前：

```sh
bunx soroe build -o review --compare main=./main --compare v2.0=./v2.0
```

第一个 `=` 之前的部分是标题，除非其中有 `/`、`:`、`?` 或 `#`。本身带有 `=` 的相对地址请以 `./` 开头。

目录只在有人选择它时才加载。

### 自各个时间点以来的变化 {#what-changed-since-each-point}

[更改的故事列表](#the-stories-that-changed)也随所选的时间点变化。用配置中的 `ref` 说明每个目录是从哪个 git ref 构建的，
或者按相同的顺序，为每个 `--compare` 写一个 `--review`：

```ts file=soroe.config.ts project=refs
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: [
    { url: './main', title: 'main' },
    { url: './v2.0', title: 'v2.0', ref: 'v2.0' },
  ],
});
```

这样，`soroe build --review origin/main` 会为每个有 ref 的目录写出一个列表：第一个是自 `origin/main` 以来更改的故事，
第二个是自 `v2.0` 以来更改的故事。所有组件的页面上有与比较相同的时间点列表，标记的是所选时间点以来的更改，从页面打开的故事
会与该时间点比较。对于没有 ref 的目录，页面会说明它没有列表。列表需要 git 历史，所以只在使用 `--review` 时写出。

### 与任意版本比较 {#every-release}

要与任意一次发布比较，请为每次发布在单独的地址上发布一次目录，之后就让它留在那里。你的目录只保存地址的列表，
因此不会随着发布次数增多而变大。配置是 TypeScript，可以从 git 标签生成列表，最新的排在最前：

```ts file=soroe.config.ts project=releases
import { defineConfig } from '@soroe/soroe';

const tags = await Bun.$`git tag --list 'v*' --sort=-v:refname`.text();
const releases = tags.split('\n').filter((tag) => tag !== '');

export default defineConfig({
  compare: [
    { url: 'https://design.example.com/main', title: 'main' },
    ...releases.map((tag) => ({
      url: `https://design.example.com/${tag}`,
      title: tag,
      ref: tag,
    })),
  ],
});
```

新的标签无需修改配置，下次构建时就会出现在列表中。构建需要标签：在 GitHub Actions 中，请为 `actions/checkout`
设置 `fetch-depth: 0`。

### 构建过去的目录 {#building-the-catalogs-from-before}

Soroe 不会构建它们：每个目录都需要其提交对应的依赖。如果每次发布都已经公开了目录，把这些地址写进 `compare`，
就什么都不用构建。否则，把每个 ref 检出到各自的文件夹并在那里构建；要先构建当前分支，因为构建会清空输出文件夹：

```sh
bunx soroe build -o review \
  --compare main=./main --review origin/main \
  --compare v2.0=./v2.0 --review v2.0
for ref in origin/main v2.0; do
  git worktree add "../at-${ref##*/}" "$ref"
  (cd "../at-${ref##*/}" && bun install && bunx soroe build -o "$OLDPWD/review/${ref##*/}")
done
bunx soroe preview -o review
```

每一个都是完整的目录，所以每增加一个时间点，要上传的文件夹就增大一次构建的大小。标签不会改变：在 CI 中，
把标签的目录放进以提交为键的缓存，就只需重新构建当前分支和 `main`。

### 由旧版本构建的目录 {#catalogs-of-older-versions}

发布的目录会保持构建时的样子，因此构建它的 Soroe 版本可能比你的旧。不需要重新构建：0.0.1 以来所有版本的目录都可以比较。
Soroe 的每次更改，都会用已发布版本构建的目录进行测试。

_在 0.1.0-beta.1 之后新增（[新增内容](../whats-new.md)）。_ 目录会在 `index.json` 中写明由哪个版本构建。当两边可能因为你的更改以外的
原因而不同时，故事上方的栏会说明：

- **有 arg 未能传到。** 位于其他源的目录通过地址得到你的 args，而地址无法传递某些字符，例如 `<` 和 `/`。在 0.1.0-alpha.10
  之前构建的目录，也不接受地址中 ASCII 以外的文字，例如日语。要用任意 arg 比较，请从同一个源提供这些目录。
- **另一个目录比你的更新。** 它由你的 Soroe 不认识的版本构建。

## 用于 pull request {#for-a-pull-request}

把基础分支和 pull request 构建到同一个文件夹中，并让其中一个指向另一个。`--compare` 可以在不修改配置的情况下设置地址，
`--review` 会加上[更改的故事列表](#the-stories-that-changed)：

```sh
bunx soroe build -o review --compare ./before --review origin/main
git worktree add ../base origin/main
(cd ../base && bun install && bunx soroe build -o "$OLDPWD/review/before")
bunx soroe preview -o review
```

请先构建 pull request：构建会清空输出文件夹。

把 `review/` 上传到任意静态托管服务即可分享。相对地址以目录自身的页面为起点。

## 更改的故事 {#the-stories-that-changed}

_在 0.1.0-alpha.4 之后新增（[新增内容](../whats-new.md)）。_

![所有组件的页面，只显示更改的组件，每个都带有新增、已修改或相关的标记](../../images/zh/review.webp)

`soroe build --review <ref>` 会找出分支从该 git ref 分出之后更改的故事，并在目录中加上标记。请在 pull request
中链接到 `?path=/review/`：它会打开[所有组件的页面](../get-started/browse-stories.md#see-components-side-by-side)，并且只显示更改的组件。

- 该页面上的每个组件都带有**新增**、**已修改**或**相关**的标记。“已修改”是已更改组件自身的故事；如果它没有自己的故事，则是直接使用它的故事。
  “相关”是在其他内容中用到已更改组件的故事。
- 页面顶部的**仅更改的**用于在更改的组件和所有组件之间切换。
- 如果有可比较的目录，点击后故事会在上面的比较视图中打开。故事上方的工具条可以逐个切换到其他故事（已修改的排在最前），也可以回到该页面。
- 点击侧边栏顶部的**比较模式**时，如果当前故事有更改，会直接比较该故事；如果没有，则打开第一个更改的故事。再次点击会回到平常的显示。
- 在比较模式下，侧边栏只列出更改的故事。要同时查看其他故事，请在筛选框下方选择**全部**。有新增或已修改故事的组件，其文档页面也会保留在列表中，但没有标记。

![文档页面中更改的行：删除的行为红色并带减号，添加的行为绿色并带加号](../../images/zh/compare-docs.webp)

用 MDX 或 Markdown 编写的**文档页面**按文本比较。在比较模式下，更改过的页面会像 pull request 那样显示各行：删除的行带 **−**，添加的行带 **+**，可以显示为一列，也可以左右并排。
在上方选择**页面**，则显示页面本身。在所有组件的页面上，更改的组件下方会为每个这样的文档页面列出一行，展开即可查看更改的行；已删除的页面也会列出。如果页面导入了其他页面（例如译文），
它们的更改也会一并显示。

这些行会写入目录，因此能打开目录的人都能看到。注释会被去掉：`{/* … */}` 和 `<!-- … -->` 会变成空行，只更改了注释的页面不会列出。页面的 `import` 和 `export` 行中的 JavaScript 注释会保留。

列表根据文件中自该 ref 以来更改的部分，以及每个故事使用的内容（包括样式表）生成。它会跟踪故事导入的名称：只从 `components/index.ts` 导入 `Button`
的故事，在 `Badge` 更改时不会列出。只更改注释、类型或格式时，不会列出任何故事。文件加载时执行的操作（例如 `customElements.define()`）更改时，会列出加载该文件的所有故事。

列表显示的是外观**可能**不同的故事：使用了已更改组件的故事，不一定显示更改的那一部分。要了解哪些故事的外观确实不同，请运行[与基础分支比较的视觉测试](../writing-tests/visual-testing.md#comparing-against-the-base-branch-instead)。

更改预览文件、它使用的内容或配置，可能影响所有故事。这时页面会给出这些文件的名称，而不是列出整个目录。没有任何故事导入的已更改组件和样式表，也会给出名称。

git 需要分支分出位置之前的历史记录。在 GitHub Actions 中，请为 `actions/checkout` 设置 `fetch-depth: 0`。否则构建会报错并停止。

## 限制 {#limits}

- 与[组合](./composition.md)一样，另一个目录必须允许对其 `index.json` 的跨源请求。Soroe 开发服务器和 `soroe preview` 允许同一台机器上的页面读取。
- 如果另一个目录中没有某个故事（新增或已重命名），界面会给出提示，并只显示当前版本。文档页面也是如此。组合目录中的故事和文档页面不能比较：比较模式仍保持打开，工具条会给出提示。
- 无法写入地址的 args（例如函数）在另一个版本中保持其原有的值。
- 与你的目录同源的目录（例如上面的 `before` 文件夹）会与你的滚动同步移动；如果它是用 Soroe 构建的，切换到其他故事时也不会重新加载。
  位于其他源的目录会在每次切换故事时重新加载，滚动时也会稍晚一点跟上；这种情况下，一起滚动需要两边都使用 Soroe 0.0.4 或更高版本：与更旧的版本或 Storybook 构建比较时，两边各自滚动。故事内部的滚动区域始终各自滚动。

<!-- translated from: 0b882414de0a -->
