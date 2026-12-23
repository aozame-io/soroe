# テストカバレッジ

`soroe test --coverage` は、ストーリーが自分のコードのどの行と関数を実行したかを計測します。Storybook の test-runner が
`@storybook/addon-coverage` を使って計測するのと同じことを、コードに計測用の処理を埋め込まずに行います。ストーリーの実行中に Chrome が
カバレッジを記録し（V8 の precise coverage）、ビルドのソースマップで、記録した回数を元のソースファイルに対応付けます。

```sh
bunx soroe test --coverage
```

コマンドは表を出力し、`coverage/storybook/` に 2 つのレポートを書きます。

| ファイル                  | 形式                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `lcov.info`               | LCOV。Codecov、Coveralls、SonarQube、エディターのプラグインが読む                                |
| `coverage-storybook.json` | Istanbul の JSON。Storybook の test-runner が書くファイルと同じで、`nyc report` で HTML にできる |

別のフォルダに書き出すには `--coverage-directory <dir>` を使います。

## カタログの中で {#in-the-catalog}

_0.1.0-alpha.1 より後に追加（[新着情報](../whats-new.md)）。_

開発サーバーの[テストウィジェット](./index.md#the-testing-widget)で**カバレッジ**をオンにして、すべてのテストを実行します。ウィジェットに、
実行された行の割合が出ます（Storybook と同じく、50% 未満は赤、80% 未満は黄色）。割合を押すと、ファイルごとに各行を確かめられる
レポート（`/coverage/index.html`）が開きます。ウォッチモードと、一部のストーリーだけの実行では、カバレッジを計測しません。

## 対象になるファイル {#which-files-count}

既定では、ストーリーが読み込むプロジェクトのすべてのファイルが対象です。ただし、`node_modules`、ストーリー、MDX のページ、テストと
モック（`__tests__`、`__mocks__`、`*.test.*`、`*.spec.*`）、`.soroe/` と `.storybook/` のフォルダは除きます。Storybook と同じく、
`@storybook/addon-coverage` の `istanbul.include` と `istanbul.exclude` オプションで絞れます。アドオンは組み込み済みなので、
パッケージを入れる必要はありません。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [
    {
      name: '@storybook/addon-coverage',
      options: { istanbul: { include: ['src/**'], exclude: ['src/generated/**'] } },
    },
  ],
});
```

パターンはプロジェクトのルートからの相対の glob です。`exclude` は既定のリストを置き換えます。

## Storybook との違い {#differs-from-storybook}

- 計測するのは行と関数で、分岐と文は計測しません（V8 が数えるのはコードの範囲で、Istanbul のような文の単位ではありません）。JSON では 1 行が 1 つの文に
  なり、`branchMap` は空です。
- 自動モックに置き換えたモジュールは、ストーリーが本物のファイルを読み込まないので、実行されなかったものとして数えます。
- アドオンのほかの `istanbul` オプション（`extension`、`cwd`、`nycrcPath` など）は無視します。

## まだ対応していないこと {#not-yet-supported}

- `@soroe/soroe/vitest` と `@soroe/soroe/bun-test` からのカバレッジ。それぞれのカバレッジ機能（`vitest --coverage`、
  `bun test --coverage`）を使ってください。

<!-- translated from: 9887fda25c59 -->
