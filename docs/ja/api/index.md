# API リファレンス

| リファレンス                                  | 内容                                                         |
| --------------------------------------------- | ------------------------------------------------------------ |
| [メイン設定](./main-config.md)                | `soroe.config.ts` のすべてのオプション                       |
| [プレビュー](./preview.md)                    | `.soroe/preview.ts` からエクスポートできるもの               |
| [CSF](./csf.md)                               | meta とストーリーのフィールド                                |
| [Parameters](./parameters.md)                 | Soroe と同梱アドオンが読むすべての parameters                |
| [ArgTypes](./arg-types.md)                    | `argTypes` のすべてのフィールド                              |
| [Doc blocks](../writing-docs/doc-blocks.md)   | `@soroe/soroe/blocks` のブロック                             |
| [CLI](./cli.md)                               | `soroe` のコマンドとオプション                               |
| [ポータブルストーリー](./portable-stories.md) | `composeStories`、`composeStory`、`setProjectAnnotations`    |
| [レンダラー](./renderer.md)                   | ほかの UI ライブラリ向けにレンダラーを書く                   |
| [アドオン API](../addons/addons-api.md)       | `@soroe/soroe/manager`、`@soroe/soroe/preview-api`、イベント |

## パッケージのエントリーポイント {#package-entry-points}

| インポート                                             | 内容                                                                                              | Storybook で対応するもの              |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `@soroe/soroe`                                         | `defineConfig`、`definePreview`、型（`Meta`、`StoryObj`、`Preview` など）、`composeStories`、`sb` | `storybook`、`@storybook/<framework>` |
| `@soroe/soroe/test`                                    | `expect`、`fn`、`spyOn`、`userEvent`、`within`、`screen`、`waitFor`、クエリ、`mocked`             | `storybook/test`                      |
| `@soroe/soroe/preview-api`                             | プレビューのフック、`addons.getChannel()`                                                         | `storybook/preview-api`               |
| `@soroe/soroe/manager`                                 | マネージャー API、フック、UI のヘルパー                                                           | `storybook/manager-api`               |
| `@soroe/soroe/theming`                                 | `create`、`themes`                                                                                | `storybook/theming`                   |
| `@soroe/soroe/core-events`                             | イベント名                                                                                        | `storybook/internal/core-events`      |
| `@soroe/soroe/viewport`                                | `INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`                                                          | `storybook/viewport`                  |
| `@soroe/soroe/highlight`                               | Highlight のイベント                                                                              | `storybook/highlight`                 |
| `@soroe/soroe/blocks`                                  | MDX 用の Doc blocks                                                                               | `@storybook/addon-docs/blocks`        |
| `@soroe/soroe/vitest`                                  | Vitest プラグイン                                                                                 | `@storybook/addon-vitest`             |
| `@soroe/soroe/bun-test`                                | `testAllStories`、`testStories`                                                                   | —                                     |
| `@soroe/soroe/playwright`                              | `gotoStory`（Playwright のテスト用）                                                              | —                                     |
| `@soroe/soroe/<renderer>`                              | `react`、`preact`、`vue`、`svelte`、`lit`、`hono`、`vanilla` のレンダラー                         | `@storybook/<renderer>`               |
| `@soroe/soroe/plugins/vue`、`/plugins/svelte`          | `.vue` と `.svelte` の Bun プラグイン                                                             | —                                     |
| `@soroe/soroe/nextjs`、`/nuxt`、`/sveltekit`、`/astro` | フレームワークのプリセット・プラグイン・モック                                                    | `@storybook/nextjs` など              |
| `@soroe/soroe/addons/*`                                | 同梱のアドオン                                                                                    | 各アドオンのパッケージ                |
| `@soroe/soroe/storybook-compat`                        | Storybook のアドオンのプレビュー側コードのための Bun プラグイン                                   | —                                     |

`@soroe/soroe` 自体がエクスポートする `fn`、`find`、`type`、`waitFor`、`assert`、`sleep` は、互換のために残している古い
ヘルパーです。新しいコードでは、`storybook/test` を使うのと同じように `@soroe/soroe/test` のものを使ってください。

<!-- translated from: f1e4182851c6 -->
