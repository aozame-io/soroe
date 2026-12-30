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

| インポート                                                                | 内容                                                                                                           | Storybook で対応するもの              |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `@soroe/soroe`                                                            | `defineConfig`、`definePreview`、型（`Meta`、`StoryObj`、`Preview` など）、`composeStories`、`sb`              | `storybook`、`@storybook/<framework>` |
| `@soroe/soroe/test`                                                       | `expect`、`fn`、`spyOn`、`userEvent`、`within`、`screen`、`waitFor`、クエリ、`mocked`                          | `storybook/test`                      |
| `@soroe/soroe/actions`                                                    | `action`、`actions`、`configureActions`                                                                        | `storybook/actions`                   |
| `@soroe/soroe/preview-api`                                                | プレビューのフック、`addons.getChannel()`                                                                      | `storybook/preview-api`               |
| `@soroe/soroe/manager`                                                    | マネージャー API、フック、UI のヘルパー                                                                        | `storybook/manager-api`               |
| `@soroe/soroe/ui`                                                         | アドオンで使うボタン・入力欄・表などの部品（[UI の組み立て](../addons/addons-api.md#building-ui)）             | —                                     |
| `@soroe/soroe/core-server`                                                | [アドオンのサーバー側のコード](../addons/writing-presets.md#running-in-the-dev-server)で使うステータスのストア | `storybook/internal/core-server`      |
| `@soroe/soroe/theming`                                                    | `create`、`themes`                                                                                             | `storybook/theming`                   |
| `@soroe/soroe/core-events`                                                | イベント名                                                                                                     | `storybook/internal/core-events`      |
| `@soroe/soroe/viewport`                                                   | `DEVICE_VIEWPORTS`、`INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`                                                   | `storybook/viewport`                  |
| `@soroe/soroe/highlight`                                                  | Highlight のイベント                                                                                           | `storybook/highlight`                 |
| `@soroe/soroe/blocks`                                                     | MDX 用の Doc blocks                                                                                            | `@storybook/addon-docs/blocks`        |
| `@soroe/soroe/vitest`                                                     | Vitest プラグイン                                                                                              | `@storybook/addon-vitest`             |
| `@soroe/soroe/bun-test`                                                   | `testAllStories`、`testStories`                                                                                | —                                     |
| `@soroe/soroe/playwright`                                                 | `gotoStory`（Playwright のテスト用）                                                                           | —                                     |
| `@soroe/soroe/<renderer>`                                                 | `react`、`preact`、`vue`、`svelte`、`lit`、`angular`、`hono`、`vanilla` のレンダラー                           | `@storybook/<renderer>`               |
| `@soroe/soroe/plugins/vue`、`/plugins/svelte`、`/plugins/angular`         | Vue、Svelte、Angular のコンポーネントをコンパイルする Bun プラグイン                                           | —                                     |
| `@soroe/soroe/nextjs`、`/nuxt`、`/sveltekit`、`/astro`、`/tanstack-react` | フレームワークのプリセット・プラグイン・モック                                                                 | `@storybook/nextjs` など              |
| `@soroe/soroe/addons/*`                                                   | 同梱のアドオン                                                                                                 | 各アドオンのパッケージ                |
| `@soroe/soroe/storybook-compat`                                           | Storybook のアドオンのプレビュー側コードのための Bun プラグイン                                                | —                                     |

<!-- translated from: 1e654b38ba64 -->
