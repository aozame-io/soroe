# 环境变量

画布中的代码在浏览器中运行，那里没有 `process.env`。与 Storybook 一样，名称以 `STORYBOOK_` 开头的变量（来自 shell 或 `.env` 文件）可以在故事中以
`process.env.STORYBOOK_NAME` 读取，`env` 选项则可以添加更多变量：

```ts file=soroe.config.ts project=env
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  env: (env) => ({ ...env, API_URL: process.env['API_URL'] ?? 'https://api.example.com' }),
});
```

`env` 也可以是由名称和值组成的对象。其他表达式请在 `soroe.config.ts` 中用 `define` 替换；这些值会作为代码插入，因此字符串必须经过 JSON 编码：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  define: {
    'process.env.API_URL': JSON.stringify(process.env['API_URL'] ?? 'https://api.example.com'),
    'import.meta.env.FEATURE_FLAGS': JSON.stringify('search,checkout'),
  },
});
```

配置文件在 Bun 中运行，Bun 会加载 `.env` 文件，因此可以在那里使用 `.env`、`.env.local` 和 shell 中的值。`process.env.NODE_ENV` 会自动设置：开发服务器上为
`development`，构建时为 `production`。

框架预设以同样的方式公开各自的公共变量：[Next.js](../get-started/frameworks/nextjs.md) 为 `NEXT_PUBLIC_*`，[Astro](../get-started/frameworks/astro.md) 为
`PUBLIC_*`，[SvelteKit](../get-started/frameworks/sveltekit.md) 为 `$env/*/public`。

`define` 中只能放可以公开的值，因为它们会出现在构建后的 JavaScript 中。

在开发服务器上，Bun 的打包器不接受 `define`，因此 `process.env.NAME` 和普通名称（`__APP_VERSION__`）改为在运行时设置；`import.meta.env.NAME` 等其他表达式只在
构建时替换。

<!-- translated from: 0875545c5858 -->
