# 粘贴到其他地方的链接

_在 0.1.0-alpha.8 之后添加（[更新内容](../whats-new.md)）。_

把链接粘贴到 Slack、Discord、X 或 Confluence 时，它们会读取链接指向的页面，并显示带标题和图片的卡片。它们不运行脚本，因此
目录中的每个链接在它们看来都一样。在配置中写上 `share` 后，构建会为每个故事添加一个小页面，说明这是哪个故事：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  share: {
    url: 'https://ui.example.com/', // where the catalog will be
    pictures: true, // a picture of every story
  },
});
```

此后，工具栏的复制链接按钮会复制该页面的地址，例如
`https://ui.example.com/share/components-button--primary.html`。打开它的人会看到目录中的这个故事，args 和 globals 也相同。
`?path=/story/…` 形式的链接照常可用。

| 选项       | 作用                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------- |
| `url`      | 目录的完整地址。没有它时 `share` 不起作用，因此可以用 CI 的环境变量来启用                          |
| `pictures` | 构建时为每个故事截图。默认为 `false`                                                               |
| `image`    | 用于目录本身、文档页面以及没有图片的故事：图片地址，或 `staticDirs` 中的文件名（例如 `share.png`） |

- 截图和[测试](../writing-tests/index.md)一样需要 Chrome，也会延长构建时间。请只在发布目录的构建中启用
- 失败的故事没有自己的图片。构建会显示它的名称并继续
- 只有在 `url` 的地址打开目录时才使用这些页面。在自己的电脑上，按钮照旧复制地址栏中的 URL

## GitHub

GitHub 不会为指向其他网站的链接显示卡片。请使用复制链接按钮旁边的“复制为 Markdown”：它会复制链接到故事的图片和标题，可以粘贴到
issue、pull request 或 README 中。

## 谁能看到 {#who-can-see-it}

- 对方网站必须能访问目录。如果目录需要登录或位于公司内网，链接就不会变成卡片
- 知道链接的人都能看到标题和图片，对方网站也会保留副本。如果故事需要保密，请不要启用 `pictures`
- 更改之后，网站可能在一段时间内仍显示旧图片

<!-- translated from: 229a1d1bd473 -->
