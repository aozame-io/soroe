# 目录展示

这里的目录都用 Soroe 构建，可以直接打开试用。第一组是知名开源项目为 Storybook 编写的故事。第二组是同一个目录，
用十种[主题](./configure/theming.md)改变了 Soroe 自身界面的样子。第三组来自 [`examples/`](../../examples) 文件夹，完整列表见[在线示例](./examples.md)。

::: info 非官方构建
这些开源目录由我们从公开仓库自行构建，用来展示它们的故事可以在 Soroe 中运行。这些项目并未使用、审阅或认可 Soroe。
名称和商标归各自所有者所有。每个目录都附有其中所有内容的许可证和声明，部分故事会从其他网站加载图片。

如果你是其中某个项目的维护者，希望修改或移除对应的目录，请[提交 issue](https://github.com/aozame-io/soroe/issues/new/choose)，
或在 GitHub 上联系 [aozame-io](https://github.com/aozame-io)。
:::

<div class="soroe-github-only">

卡片显示在[网站](https://aozame-io.github.io/soroe/zh/gallery)上，在 GitHub 上查看本文件时不会显示。

</div>

<CatalogGallery />

## 构建方式 {#how-they-are-built}

每个开源目录都从固定的提交构建。`.storybook/main` 换成了故事和预览文件相同的 `soroe.config.ts`，故事保持原样。
配置位于 [`bench/oss/overlays`](../../bench/oss/overlays)，项目所需的[少量修正](../../bench/oss/README.md#project-patches-applied-for-both-tools)也在一起。
要在自己的项目中尝试，请参阅[从 Storybook 迁移](./migration.md)。

<!-- translated from: f6e329e58dce -->
