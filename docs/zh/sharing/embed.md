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

## 让 iframe 适应故事的大小 {#fit-the-iframe-to-the-story}

_0.1.0-alpha.9 之后新增。_

用 `embed=true` 打开的故事会把自己的大小告诉嵌入它的页面：每次渲染时，以及之后大小发生变化时。嵌入页面可以属于任何来源：

```html
<iframe id="buy" title="Button, primary"></iframe>
<script>
  const catalog = 'https://ui.example.com';
  const frame = document.querySelector('#buy');
  addEventListener('message', (event) => {
    if (event.origin !== catalog || event.source !== frame.contentWindow) return;
    if (event.data?.type !== 'soroe/story-size') return;
    frame.style.height = `${event.data.height}px`;
  });
  frame.src = `${catalog}/iframe.html?id=components-button--primary&viewMode=story&embed=true`;
</script>
```

消息的格式是 `{ type: 'soroe/story-size', id, width, height }`。`id` 是故事的 id，`width` 和 `height` 是能容纳故事及其周围空白的最小窗口大小，单位为 CSS 像素。
请在注册监听器之后再设置 `src`，否则可能会错过第一条消息。

- `div`、表单等占满整行的元素与 iframe 同宽，因此 `width` 只对按钮这类有自身宽度的故事有用
- 与窗口同高（`100vh`）的故事没有自己的高度，请为它的 iframe 设置固定高度
- 文档页不会发送此消息

任何嵌入该故事的页面都能收到这些数值，但得不到故事的其他内容。

## 在沙盒 iframe 中嵌入 {#in-a-sandboxed-iframe}

_0.1.0 之后新增。_

即使 iframe 的 `sandbox` 不含 `allow-same-origin`，故事也能显示。在这种 iframe 中，浏览器不让页面使用存储、Cookie 和 Service Worker：

```html
<iframe
  sandbox="allow-scripts allow-forms"
  src="https://ui.example.com/iframe.html?id=components-button--primary&viewMode=story&embed=true"
  title="Button, primary"
></iframe>
```

- 托管目录的服务器必须返回 `Access-Control-Allow-Origin: *`，否则浏览器会拒绝加载脚本。GitHub Pages 会返回，`soroe dev` 和
  `soroe preview` 不会
- 故事存入 `localStorage` 和 `sessionStorage` 的内容只保留到 iframe 重新加载为止，存入时控制台会提示。`document.cookie` 始终为空
- [模拟的请求](../writing-stories/mocking-data-and-modules/mocking-network-requests.md#without-a-service-worker)在页面内部得到响应
- IndexedDB 和 Cache API 没有替代，使用它们的组件需要自行处理错误
- 仅适用于单个故事和文档页。完整的目录（`index.html`）无法在这种 iframe 中运行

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

<!-- translated from: 47a291a8e876 -->
