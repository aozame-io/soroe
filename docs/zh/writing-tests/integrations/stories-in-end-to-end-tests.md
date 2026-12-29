# 在端到端测试中使用故事

如果你已经在用 [Playwright](https://playwright.dev) 测试应用，这些测试也可以打开故事。故事让测试直接得到处于所需状态的组件，
无需登录，也无需背后的数据库。`gotoStory` 打开一个故事，并等到它准备就绪。

## 该用哪一个 {#which-one-to-use}

[`soroe test`](../in-ci.md) 在 Chrome 中运行所有故事，不需要编写测试文件。请先使用它，再用 Playwright 补充它做不到的事：

| 你想做的事                                      | 使用                                                              |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| 检查每个故事都能渲染，且 play 函数通过          | `soroe test`                                                      |
| 检查无障碍，或比较截图                          | `soroe test`（比较截图时加上 [`--visual`](../visual-testing.md)） |
| 在 Safari 的引擎（WebKit）或 Firefox 中试用故事 | Playwright                                                        |
| 发送真实的鼠标、键盘或触摸输入                  | Playwright                                                        |
| 在应用的测试中使用故事                          | Playwright                                                        |

## 准备 {#set-up}

项目中需要有 `@playwright/test`，Soroe 使用你安装的版本。先构建目录，再让 Playwright 提供它：

```ts nocheck
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:6007' },
  webServer: {
    command: 'bunx soroe preview --port 6007',
    url: 'http://localhost:6007',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
```

```sh
bunx soroe build && bunx playwright test
```

如果 `baseURL` 是应用的地址，请保持不变，并通过 `url` 把目录的地址传给 `gotoStory`。除了构建结果，也可以使用开发服务器。

## 测试一个故事 {#test-a-story}

```ts nocheck
// e2e/button.spec.ts
import { expect, test } from '@playwright/test';
import { gotoStory } from '@soroe/soroe/playwright';

test('the button can be pressed from the keyboard', async ({ page }) => {
  const story = await gotoStory(page, 'Components/Button/Primary');
  await page.keyboard.press('Tab');
  await expect(story.getByRole('button')).toBeFocused();
});
```

用侧边栏中显示的名称指定故事，或使用其 URL 中的 id（`components-button--primary`）。

`gotoStory` 在故事渲染完成且 play 函数结束后返回。返回值是一个 Playwright 定位器，指向渲染故事的元素。故事放在别处的内容，
例如 `<body>` 中的对话框，请通过 `page` 查找。

故事抛出异常或 play 函数失败时，测试会以故事自身的错误失败。没有 `!test` 标签的故事什么都没渲染，或者没有该名称的故事时，测试也会失败。

| 选项      | 含义                                                                              |
| --------- | --------------------------------------------------------------------------------- |
| `args`    | 覆盖故事自身值的 [args](../../writing-stories/args.md)，例如 `{ disabled: true }` |
| `globals` | [globals](../../essentials/toolbars-and-globals.md)，例如 `{ theme: 'dark' }`     |
| `url`     | 目录的地址。默认为 Playwright 配置中的 `baseURL`                                  |
| `timeout` | 等待故事及其 play 函数的时间（毫秒）。默认为 15000                                |

`args` 和 `globals` 通过目录的 URL 传递，而 URL 只能容纳[简单的值](../../writing-stories/args.md#args-in-the-url)。传入其他值时，
`gotoStory` 会抛出错误，请改为编写使用该值的故事。窗口大小由 Playwright 决定，不受故事的 `viewport` 影响。

## 在每个浏览器中运行每个故事 {#every-story-in-every-browser}

下面这一个文件会在配置中的所有浏览器里打开每个故事，故事或其 play 函数失败时，测试也会失败：

```ts nocheck
// e2e/stories.spec.ts
import { readFileSync } from 'node:fs';

import { test } from '@playwright/test';
import { gotoStory } from '@soroe/soroe/playwright';

type Entry = { id: string; title: string; name: string; type: string; tags: string[] };
const index = JSON.parse(readFileSync('catalog-static/index.json', 'utf8')) as {
  entries: Record<string, Entry>;
};

for (const { id, title, name, type, tags } of Object.values(index.entries)) {
  if (type !== 'story' || !tags.includes('test')) continue;
  test(`${title}/${name}`, async ({ page }) => {
    await gotoStory(page, id);
  });
}
```

`index.json` 是构建结果的一部分，因此请先构建目录。与 `soroe test` 一样，带有 `!test` 标签的故事会被排除。

**与 Storybook 的区别**：Storybook 的指南用 `page.goto` 打开 `iframe.html?id=…`。这种方式在这里也可用，但不会等待 play 函数，
也不会报告它的错误。不支持使用 `@playwright/experimental-ct-*` 和 `createTest` 的组件测试。

<!-- translated from: 7cf01ece2c2c -->
