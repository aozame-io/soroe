# 嵌入故事

打开 `iframe.html`，就可以单独显示某个故事，而不带周围的目录界面：

```html
<iframe
  src="https://ui.example.com/iframe.html?id=components-button--primary&viewMode=story"
  width="100%"
  height="200"
  title="Button, primary"
></iframe>
```

按照与目录 URL 相同的格式添加 `args=` 和 `globals=` 可以选择状态，例如
`&args=label:Buy+now&globals=backgrounds.value:dark`。

添加 `embed=true` 可以只显示故事而不运行其 play 函数，与 Storybook 相同。

## 以精简界面嵌入目录 {#embedding-the-catalog-with-a-reduced-ui}

要嵌入完整的目录但隐藏部分界面，请用以下查询参数（与 Storybook 相同）打开 `index.html`。它们只对这次访问生效，不会保存。

| 参数              | 效果                                                    |
| ----------------- | ------------------------------------------------------- |
| `full=1`          | 只显示画布                                              |
| `nav=0`           | 隐藏侧边栏                                              |
| `panel=0`         | 隐藏插件面板；`panel=right` / `panel=bottom` 设置其位置 |
| `addonPanel=<id>` | 选择面板，例如 `addonPanel=controls`                    |
| `shortcuts=0`     | 关闭键盘快捷键                                          |

你添加的其他查询参数（如 `?theme=dark`）会传给 `iframe.html`，预览代码可以在那里读取。

开发服务器只能被同一台机器上的页面嵌入（[安全](../api/main-config.md#security)）；构建后的目录可以嵌入任何地方。如果只需要嵌入故事，
`soroe build --preview-only` 会省去目录界面。

## 文档页 {#docs-pages}

文档页也由同一个 `iframe.html` 渲染，加上 `viewMode=docs` 即可：
`iframe.html?id=components-button--docs&viewMode=docs`。

<!-- translated from: 8f40fca16ec3 -->
