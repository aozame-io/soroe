# 组合

组合功能可以在你的目录中显示其他目录：它们的故事显示在你的侧边栏中专属的标题下，可以搜索，并在你的画布中打开。你可以借此把设计
系统和使用它的应用放在一起浏览，或在一处查看多个团队的目录。它支持其他 Soroe 构建，以及 Storybook 构建（第 6 版及以后）。

![从 React 展示目录的侧边栏打开的 Vue 目录故事；面板说明它来自哪个目录，并提供在该目录中打开的链接](../../images/zh/composition.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  refs: {
    design: { title: 'Design system', url: 'https://design.example.com' },
    legacy: { title: 'Legacy', url: 'https://legacy.example.com/storybook', expanded: false },
    // Temporarily turned off
    experiments: false,
  },
});
```

- 键（`design`）是一个简短的 id。ref 中故事的 id 形如 `design_button--primary`，与 Storybook 的格式相同，因此指向
  `?path=/story/design_button--primary` 的链接可以使用。
- `expanded: false` 让 ref 在侧边栏中默认折叠。
- 对方的目录必须允许对其 `index.json`（Storybook 6 为 `stories.json`）的跨源请求。`soroe preview` 默认已经
  允许。Soroe 的开发服务器允许本机的页面和[允许的主机](../api/main-config.md#security)上的页面。
- 如果对方是 Soroe 构建，并且有无需登录即可读取的 `soroe-search.json`（0.0.3 之后新增），搜索也会查找其中的文档和说明。
- 画布会加载 ref 自己的 `iframe.html`。控件等面板属于对方的目录，因此面板中会显示一个链接，用来在那里打开该故事。
- 无法加载的 ref 在侧边栏中没有条目。与 Storybook 一样，树的下方会显示它的名称、地址和**重试**按钮；浏览器控制台会显示警告。

- 没有 `title` 时，标签由键生成（`design-system` 变为“Design System”）。
- `build --test` 和 `soroe test` 不包含组合进来的目录。
- **开发服务器**只能被同一台机器上的目录组合，除非它设置了
  [`security.insecureRemoteIframeEmbed`](../api/main-config.md#security)。

## 私有目录 {#private-catalogs}

另一个目录由浏览器直接加载，因此只要你的浏览器有权查看，需要登录的目录也可以使用：

- **Cookie**：目录拒绝请求时，会带上读者在该站点的 Cookie 再次请求。此时服务器必须在 `access-control-allow-origin` 中返回你的目录的地址
  （不能是 `*`），并返回 `access-control-allow-credentials: true`；其 Cookie 需要 `SameSite=None; Secure`。
- **登录页面**：如果目录对 `index.json` 返回状态码 401 和 JSON `{ "loginUrl": "https://…" }`，侧边栏中会出现**登录**按钮。点击后在新窗口中
  打开该页面，窗口关闭后会重新加载目录。Storybook 所要求的响应也是如此。
- **Basic 认证**：把用户名和密码写在 URL 中：`https://user:password@design.example.com`。请求索引时，它们作为 `Authorization` 标头发送。
  故事本身显示在 iframe 中，由浏览器自行询问密码。任何能打开你的目录的人都能从页面中读到这个密码，因此不要使用在其他地方也有效的密码。

## 依赖包的目录 {#catalogs-of-your-dependencies}

包可以在自己的 `package.json` 中注明其目录的发布地址：

```json
{
  "name": "@acme/design-system",
  "storybook": { "title": "Acme design system", "url": "https://design.example.com" }
}
```

在 `dependencies` 或 `devDependencies` 中列出该包的项目，无需任何配置就会显示这个目录。要排除它或指向其他地址，请用包名作为键：

```ts file=soroe.config.ts project=dependencies
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  refs: {
    '@acme/design-system': { disable: true },
    '@acme/icons': { title: 'Icons (local)', url: 'http://localhost:7007' },
  },
});
```

<!-- translated from: fc2ccc4216ba -->
