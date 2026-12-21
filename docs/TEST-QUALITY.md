# テストの質の点検（2026-12-21）

カバレッジ 90% は「その行が動いた」ことしか言わない。結果を本当に確かめているか（壊したら落ちるか）を、
ユニットテスト（`bun test`）と E2E（Playwright、`examples/apps` の全ストーリー試験）について調べた。
直したものはこのページと同じ PR に入っている。

## まとめ

- **ユニットテストは概ねしっかりしている。** 975 本・`expect` 3,347 回、`skip` / `only` / `todo` は無い
  （`--https` の 1 本だけ openssl が無い環境で `skipIf`）。expect を 1 回も呼ばない試験は、ストーリーを描画するだけの 6 本と
  ESLint の RuleTester（node:assert で判定）だけ。スナップショットに頼った試験も無い。
- **ミューテーション試験（わざと埋めた小さなバグを試験が見つけるか）では、主要 24 ファイル・561 体のうち 446 体（80%）を検出。**
  弱かったのは設定の読み取り（`tagsOptions` 50%、`config` の既定値と renderer の自動判別）、`storySort`（65%）、
  画像比較 `imageDiff`（52%）。前の 3 つと PNG・`argTypes.if` は試験を足して直した。
- **E2E の判定は具体的**（URL・クラス・テキスト・CSS まで見ている）。弱い判定 3 か所と、**負荷が高いと揺れる試験 1 本**
  （ビルド側で 9 回に 1 回ほど落ちた）を直した。CI は `retries: 2` なので、この揺れは今まで隠れていた。
- **`examples/apps`（7 フレームワークの全ストーリー試験）では、a11y の検査が実は 1 つも走っていなかった。**
  a11y を `@soroe/addon-a11y` に分けたとき（PR 64）、この 7 つの設定にアドオンが入っていなかったため。
  アドオンを足し、`a11y.test: 'error'` にした（今は違反 0 件。1 フレームワーク 0.5 秒ほど増える）。

## やり方

### ユニットテスト

- 静的な洗い出し: `skip` / `only` / `todo` / 固定の `sleep`、`toBeDefined()` などゆるい判定の数、expect を呼ばない試験
  （`bun test --reporter=junit` の `assertions="0"`）。
- ミューテーション: [bench/mutation/](../bench/mutation/mutate.ts)。ファイルごとに演算子や真偽値・条件・戻り値などを 1 か所だけ変え
  （乱数は種固定で 25 体まで）、そのファイルを（src 経由も含め）読む試験だけを `--bail` で回す。
  Stryker は bun test 用のランナーが無く、全試験（約 90 秒）を変異ごとに回すことになるので使わなかった。
  `tests/runner.test.ts`（約 1 分）は runner 以外では外した。

```sh
bun bench/mutation/mutate.ts src/storySort.ts src/png.ts   # 結果は bench/mutation/results/
```

「生き残った」変異は、試験の穴か、結果が変わらない変更（キャッシュの上限、速い道と遅い道が同じ答えになるなど）のどちらか。
点数より生き残りの中身を読む。

### E2E

- spec 15 本を読み、判定の弱いところを探した。
- `--repeat-each 3` で全体（dev とビルド、507 本）を回して揺れを探した。直した後は 507 本すべて通過。
- `soroe test --cwd examples/apps/<各フレームワーク>` を回し、何を確かめているかを見た。

## ミューテーションの結果（直す前）

| ファイル                           | 検出     | 生き残りの主な中身                                                                                                        |
| ---------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `src/tagsOptions.ts`               | 10/20    | 型の違う値を捨てる処理がまったく試されていなかった → **直した**                                                           |
| `src/imageDiff.ts`                 | 13/25    | 片方にしか無い領域（色が一致すると見逃す）→ **直した**。アンチエイリアス判定の細部、速い道                                |
| `src/builder.ts`                   | 16/25    | `managerMode: 'react'` でのプラグインの選び分け、出力が無いときのエラー                                                   |
| `src/client/preview/controller.ts` | 16/25    | `runEffects`・beforeEach の片付けの保存（E2E では通る。ユニットでは見ていない）                                           |
| `src/storySort.ts`                 | 13/20    | `*` の無い order、短いタイトルが先、親のストーリーと子コンポーネントの並び → **直した**                                   |
| `src/client/manager/api.ts`        | 17/25    | `togglePanel` などの切り替え、`resetArgs` の引数、`once`                                                                  |
| `src/spy.ts`                       | 14/20    | 配列の引数への追加を見張る処理                                                                                            |
| `src/server.ts`                    | 18/25    | 空いているポートを「次の番号」から探すこと（試験は「大きい」しか見ていない）、監視から外すフォルダ                        |
| `src/csfFactories.ts`              | 19/25    | `.extend()` で args / globals がレコードでないとき                                                                        |
| `src/config.ts`                    | 20/25    | `managerMode` の既定値、renderer の自動判別（vue など）、manager ファイルの候補 → **直した**                              |
| `src/indexer.ts`                   | 20/25    | ストーリーのソースの取り出し（`sources`）、`docs.defaultName` の細部                                                      |
| `src/compose.ts`                   | 16/20    | `Untitled` の既定タイトル、`parameters.actions` がレコードでないとき                                                      |
| `src/argTypes.ts`                  | 22/25    | `if: { eq }` が一致しない場合 → **直した**                                                                                |
| `src/png.ts`                       | 23/25    | Paeth フィルタの左上の画素（試験の画像が一次関数で、どの予測でも同じ値になっていた）→ **直した**                          |
| そのほか 10 ファイル               | 84〜100% | `csf`・`csfSource`・`mdx`・`storiesSpec`・`serialize`・`annotations`・`statusStore`・`refs`・`staticDirs`・`storyContext` |

直した後に同じ変異を当て直し、上で「直した」としたものはすべて落ちることを確かめた（`tagsOptions` は 6/6 など）。

## 直したもの

ユニットテスト

- `tests/configDefaults.test.ts`（新規）: 設定が何も無いときの既定値、package.json からの renderer 判別（6 種・devDependencies・
  React が preact/compat より先・react-dom が無ければ React ではない）、manager ファイルの 4 候補、
  `tags` と `stories` の読み取り（型の違う値を捨てる）。
- `tests/features.test.ts`: `storySort` に 4 本（`*` の無い order、前方一致のタイトル、親と子の並び、method の違い）、
  `argTypes.if` の `eq` / `neq` の不一致と、`false` に一致する場合。
- `tests/png.test.ts`: フィルタの試験画像を一次関数でない値にした（Paeth の誤りが見えるように）。片方にしか無い領域を、
  黒や透明でも差分として数えること。
- `tests/nextjsMocks.test.ts`: `mise run check`（ほかのタスクと並んで回る）で 1 回、試験の後に React の scheduler が
  `window is not defined` を出して落ちた。happy-dom を外す前に React の残りの仕事を待つ（`compat*.test.ts` と同じ形）。
- `tests/docgenPackages.test.ts`: 1.1 秒の固定 `sleep` の後に「キューが空」と確かめていたのを、空になるまで待つ形に
  （キューは 1 秒後に動き出すので、遅い CI では 0.1 秒の余裕しか無かった）。

E2E

- `manager.spec.ts`「Enter で開き Escape で消す」: **揺れの原因**。Enter で開くストーリー（LoginForm / Invalid Submit）の play 関数が
  preview の入力欄に打ち込むので、検索欄に `fill` した直後にフォーカスを取られ、Escape が preview に届くことがあった。
  play の完了（Interactions タブの印が passed）を待ってから続けるようにした。直した後、3 回繰り返しで 0 件。
- `manager.spec.ts`「一致なしで空の表示」: 項目が 0 件であることしか見ていなかったので、`No stories match your search.` も確かめる。
- `addonA11y.spec.ts`「Jump to element」: 押した後を何も確かめていなかったので、要素が点滅する（強調の animation）ことを確かめる。
  続く「強調を消すと 0 件」は、点滅が 3.5 秒残るせいで既定の待ち（5 秒）ぎりぎりで通っていたので、待ちを 10 秒にした。
- `addonA11y.spec.ts`「タブを開くまで axe を読まない」: 描画が見えた直後に判定していて、少し遅れて読む不具合を見逃し得たので、
  通信が落ち着くまで待ってから確かめる。

全ストーリー試験（`mise run test:apps`）

- `examples/apps/*/soroe.config.ts` に `@soroe/addon-a11y`、`src/preview.*` に `a11y: { test: 'error' }`。
  ボタンのラベルを消すと `button-name` などで落ちることを確かめた。

## 残したもの（気づいたが、この PR では直していない）

- **`storySort` が Storybook と違うところ**（Storybook の `storySort.ts` と読み比べた）:
  - 名前の比べ方が `localeCompare(…, 'en')` で、Storybook は `{ numeric: true, sensitivity: 'accent' }`。
    `Item 2` と `Item 10` の順が逆になる。
  - `order` の `*` の直後の配列（`['*', ['Overview', '*']]`）を、Storybook は載っていない名前の子の並びに使うが、Soroe は使わない。
  - `method` を書かないとき、Storybook は載っていないタイトルを読み込み順（`configure`）のままにし、Soroe は名前順に並べる
    （ファイルの順はたいてい名前順なので、違いが出ることは少ない）。`includeNames` も無い。
    方針（Storybook に合わせる）に関わる挙動の変更なので、別に直すのがよい。
- **CI の E2E は `retries: 2`。** 揺れは通ってしまうので気づけない。Playwright の `failOnFlakyTests` か、
  レポートの flaky を定期的に見ることを検討する。
- `examples/apps/hono` の全ストーリー試験が 1 回だけ 1 件落ちた（設定を変えた直後の 1 回目）。その後 6 回は再現しなかった。
- ユニットで弱いまま残したもの: 上の表の `builder`（React 互換モードのプラグイン）、`client/manager/api`、`spy`、
  `server` のポート探し、`preview/controller`（E2E では動いているが、ユニットでは片付けや effect の呼び出しを見ていない）。
- 固定の `sleep` は他に `compat*.test.ts`（React の後片付けを待つ 100 ms）と `watchProject.test.ts`（30 / 100 ms）にある。
  今は揺れていないが、遅い環境で揺れたら最初に疑う所。
