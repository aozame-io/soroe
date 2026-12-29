# E2E テストでストーリーを使う

すでに [Playwright](https://playwright.dev) でアプリをテストしているなら、そのテストからストーリーも開けます。ストーリーを使うと、
サインインやデータベースが無くても、必要な状態のコンポーネントをテストできます。`gotoStory` はストーリーを 1 つ開き、準備ができるまで待ちます。

## どちらを使うか {#which-one-to-use}

[`soroe test`](../in-ci.md) はすべてのストーリーを Chrome で実行し、テストのファイルも要りません。まずこちらを使い、できないことに
Playwright を足してください。

| したいこと                                                    | 使うもの                                                        |
| ------------------------------------------------------------- | --------------------------------------------------------------- |
| すべてのストーリーが描画され、play 関数が成功するかを確かめる | `soroe test`                                                    |
| アクセシビリティを検査する、スクリーンショットを比べる        | `soroe test`（比べるときは [`--visual`](../visual-testing.md)） |
| Safari のエンジン（WebKit）や Firefox でストーリーを試す      | Playwright                                                      |
| 本物のマウス、キーボード、タッチの入力を送る                  | Playwright                                                      |
| アプリのテストの中でストーリーを使う                          | Playwright                                                      |

## 準備 {#set-up}

プロジェクトに `@playwright/test` を入れてください。Soroe はそれを使います。カタログをビルドし、Playwright に配信させます。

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

`baseURL` がアプリのアドレスなら、そのままにして、カタログのアドレスを `gotoStory` の `url` に渡してください。ビルドの代わりに
開発サーバーも使えます。

## ストーリーをテストする {#test-a-story}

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

ストーリーはサイドバーに出ている名前か、URL にある id（`components-button--primary`）で指定します。

`gotoStory` は、ストーリーが描画され、play 関数が終わってから戻ります。戻り値は、ストーリーを描画した要素を指す Playwright の
ロケーターです。`<body>` に出るダイアログのように、ストーリーが別の場所に出すものは `page` から探してください。

ストーリーが例外を投げたときと play 関数が失敗したときは、そのエラーでテストが失敗します。`!test` タグの無いストーリーが何も
描画しなかったときと、その名前のストーリーが無いときも失敗します。

| オプション | 意味                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------ |
| `args`     | ストーリー自身の値に重ねる [args](../../writing-stories/args.md)。例: `{ disabled: true }` |
| `globals`  | [globals](../../essentials/toolbars-and-globals.md)。例: `{ theme: 'dark' }`               |
| `url`      | カタログのアドレス。既定は Playwright の設定の `baseURL`                                   |
| `timeout`  | ストーリーと play 関数を待つ時間（ミリ秒）。既定は 15000                                   |

`args` と `globals` はカタログの URL に入れて渡します。URL に書けるのは[単純な値](../../writing-stories/args.md#args-in-the-url)だけで、
ほかの値を渡すと `gotoStory` はエラーになります。その値を使うストーリーを書いてください。ウィンドウの大きさは Playwright の設定で決まり、
ストーリーの `viewport` では変わりません。

## すべてのストーリーをすべてのブラウザーで {#every-story-in-every-browser}

次のファイル 1 つで、設定したすべてのブラウザーで各ストーリーを開けます。ストーリーか play 関数が失敗すると、テストも失敗します。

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

`index.json` はビルドで作られるので、先にカタログをビルドしてください。`!test` タグの付いたストーリーは、`soroe test` と同じく対象外です。

**Storybook との違い**: Storybook のガイドでは `page.goto` で `iframe.html?id=…` を開きます。この方法はここでも使えますが、
play 関数を待たず、そのエラーも伝えません。`@playwright/experimental-ct-*` と `createTest` によるコンポーネントテストには対応していません。

<!-- translated from: 7cf01ece2c2c -->
