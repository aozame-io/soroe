# Vitest 和 bun test

把每个故事作为测试用例，与单元测试一起运行。对每个故事进行渲染，运行其 play 函数和 `.test()`；如果设置了 `parameters.a11y.test: 'error'`，还会
执行无障碍检查。渲染器、预览文件和 `stories` 的 glob 都取自 `soroe.config.ts`，因此故事的渲染方式与目录中相同。带有 `!test` 标签的故事会被排除。

## Vitest {#vitest}

安装 Vitest 和它使用的 DOM（`bun add -d vitest happy-dom`），然后在 `vitest.config.ts` 中添加插件：

```ts nocheck
import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [soroeTest({ tags: { skip: ['wip'] } })],
  test: { environment: 'happy-dom' },
});
```

按你平时的方式运行 Vitest 即可，在 Bun（`bunx --bun vitest`）或 Node（`npx vitest`）上都可以。在 Node 上，插件会让 Bun 读取目录的配置，并像 `soroe` 命令一样查找或下载 Bun。
在使用 Vite 的应用中，请在 Vitest 配置中保留 `vite.config.ts` 的插件和别名（两者共用一个文件，或使用 `mergeConfig`）。

Vitest 默认不处理 CSS：如果 play 函数要检查计算后的样式，请设置 `test.css: true`。插件会把 `test.include` 设为你的故事，并在
每个故事文件的末尾注册测试，而不改动文件本身。结果的形式为 `src/Button.stories.tsx > Components/Button > Primary`。

### 按主题、区域设置或视口分别运行 {#once-per-theme-locale-or-viewport}

`initialGlobals` 为本次运行的所有故事设置 [globals](../../essentials/toolbars-and-globals.md)，并优先于预览文件中的设置。要用每个值测试所有故事，
请为每个值定义一个 Vitest 项目：

```ts nocheck
import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig } from 'vitest/config';

const project = (name: string, initialGlobals: Record<string, unknown>) => ({
  plugins: [soroeTest({ initialGlobals })],
  test: { name, environment: 'happy-dom' },
});

export default defineConfig({
  test: {
    projects: [
      project('light', { theme: 'light' }),
      project('dark', { theme: 'dark' }),
      project('arabic', { locale: 'ar' }),
    ],
  },
});
```

`bunx --bun vitest --project dark` 运行其中一个。故事自身的 `globals` 仍然最优先。这些值会以 JSON 形式写入测试文件，因此请使用简单的值。

### 浏览器模式 {#browser-mode}

在 Vitest 的浏览器模式（Vitest 4 及以后）中，每个故事之前页面都会调整为 globals 中 `viewport` 的大小，例如
`initialGlobals: { viewport: { value: 'mobile1' } }`；没有设置时为 1200 × 900。happy-dom 没有布局，因此在那里视口不会产生任何影响。

## bun test {#bun-test}

不需要 Vitest：安装 happy-dom 的注册包（`bun add -d @happy-dom/global-registrator`），在测试之前用它注册 DOM，然后调用 `testAllStories()`。

```toml file=bunfig.toml
[test]
preload = ["./happydom.ts"]
```

```ts file=happydom.ts
import { GlobalRegistrator } from '@happy-dom/global-registrator';

// The URL makes relative fetch() calls work with request mocks
GlobalRegistrator.register({ url: 'http://localhost:6006/' });
```

```ts file=stories.test.ts
import { testAllStories } from '@soroe/soroe/bun-test';

await testAllStories({ tags: { exclude: ['experimental'] } });
```

要测试单个文件，请使用 `testStories(await import('./src/components/Button.stories'))`。

与目录一样，插件的预览部分在两者中都会应用；模块模拟在 bun test 中有效。关于 MSW，参见
[模拟网络请求](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md#in-bun-test)。

## 选项 {#options}

两者接受相同的选项：

| 选项             | 含义                                                 |
| ---------------- | ---------------------------------------------------- |
| `tags.include`   | 只包含至少带有其中一个标签的故事                     |
| `tags.exclude`   | 排除带有其中任意标签的故事                           |
| `tags.skip`      | 将带有其中任意标签的故事报告为跳过                   |
| `a11y`           | `false` 关闭无障碍检查                               |
| `initialGlobals` | 应用于本次运行所有故事的 globals，优先于预览中的设置 |

<!-- translated from: 13e33958ca37 -->
