# エージェント向けツール

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

`soroe tools` は、カタログのコンポーネントのドキュメントをコマンドラインから AI コーディングエージェントに渡します。
ツール・引数・出力は Storybook 11 の `storybook tools` と同じなので、どちらか一方向けに書いたエージェントへの指示が、もう一方でも
使えます。

```sh
bunx soroe tools docs list                                    # every component and docs page, with its id
bunx soroe tools docs show --id components-button             # props and story code of one entry
bunx soroe tools docs show-story --storyId components-button--primary   # the code of one story
bunx soroe tools test run --changed                           # test the stories your changes affect
```

ツールはストーリーを直接読むので（データは[マニフェスト](./manifests.md)と同じ）、開発サーバーは要りません。例外は
`bunx soroe dev` とやり取りする `stories preview` と `review create` です。`test run` は、
[`soroe test`](../writing-tests/index.md) と同じくカタログをビルドしてヘッドレス Chrome でストーリーを描画します。

## ストーリーをテストする {#testing-stories}

`test run` は、ストーリーファイルをそのまま引数に取り、エージェントが次の行動を決めるのに使える Markdown を出力します。出力には、合格した
ストーリー、失敗したストーリーとそのエラー、エラーの元になったファイルの行、アクセシビリティ違反（`@soroe/addon-a11y` があるとき）、
ストーリーがコンソールに出した警告とエラー、結果が並びます。
コンポーネントのテストか、`parameters.a11y.test: 'error'` のアクセシビリティ検査が失敗したとき、または指定した
ストーリーが存在しないときは、コード 1 で終了します。

```sh
bunx soroe tools test run src/Button.stories.tsx       # story files whose path contains this
bunx soroe tools test run --changed                    # the story files of the changed stories
bunx soroe tools test run --changed main components/  # ...since this branch forked from main, in components/
bunx soroe tools test run --stories '[{"storyId":"components-button--primary"}]'
bunx soroe tools test run --a11y false                 # every story, without the accessibility part
```

```md
## Passing Stories

- components-button--primary

## Failing Stories

### components-button--danger

expected "Delete" to be in the document

at src/components/Button.stories.tsx:24

## Console Output

- **error** in components-button--danger:
  Each child in a list should have a unique "key" prop.

## Result

1 story file matches `Button`: selected 2 stories.
Failed: 1 component test failed.
Accessibility: 1 story checked, no violations. Stories with a failing component test get no accessibility result.
Console output does not fail a story, but often shows a mistake: check the messages your change caused.
```

ストーリーは開発サーバーと同じく、React などのライブラリの開発用コードで動きます。そのため、`key` の付け忘れや要素が知らない props の
ように、ライブラリが間違いを知らせる警告もここに出ます。`soroe test` は、ビルドで公開するのと同じ本番用コードで動かします。
どちらも型は検査しないので、型検査も別に実行してください。

## ツール {#tools}

| ツール                      | 引数                                                                                             | 出力                                                                                                                                                                                                                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs list`                 | 各コンポーネントのストーリーも並べるには `--withStoryIds true`                                   | すべてのコンポーネント（要約と `subcomponents` の名前付き）とドキュメントページ。ほかのツールに渡す id 付き                                                                                                                                                                                                                         |
| `docs show`                 | `--id <id>`（必須）                                                                              | コンポーネントの説明、JSDoc タグ、TypeScript のインターフェースにした props、[`subcomponents`](../writing-stories/stories-for-multiple-components.md#subcomponents) それぞれの説明と props、最初の 3 つのストーリーのコード。残りのストーリーは id だけ。紐づくドキュメントページ。ドキュメントページの id なら、そのページのソース |
| `stories find-by-component` | `--componentPaths '["src/Button.tsx"]'`（必須）、`--maxDistance <n>`（既定 3）                   | 各ファイルを描画するストーリーを、インポートの距離順に並べる。0 = ストーリーファイル自身、1 = ストーリーファイルがインポート、2 以上 = ほかのファイル経由。バレル（`Button/index.ts`）とコンポーネント（`Button/Button.tsx`）は同じものとして扱う                                                                                   |
| `stories preview`           | `--stories '[{"storyId":"…","props":{…},"globals":{…}}]'`（必須）                                | 起動中の開発サーバーのストーリーへのリンク。args と globals は URL に入る。`bunx soroe dev` が必要（別のポートは `-p`）                                                                                                                                                                                                             |
| `stories changed`           | ブランチが分岐してからのコミットも含めるには `--since <ref>`                                     | git の変更によって新規・変更・関連となるストーリーと、変更された設定ファイル、どのストーリーからも使われていない変更ファイル                                                                                                                                                                                                        |
| `docs show-story`           | `--storyId <id>`、または `--componentId <id> --storyName <name>`                                 | 1 つのストーリーのコードと、コンポーネントのインポート                                                                                                                                                                                                                                                                              |
| `test run`                  | ストーリーファイル（そのまま、または `--files`）、`--stories`、`--changed [ref]`、`--a11y false` | 上で説明した、ストーリーのテスト結果とアクセシビリティ違反                                                                                                                                                                                                                                                                          |
| `review create`             | `--title`、`--description`、`--collections`、`--changedFiles`（すべて必須）                      | 開発サーバーのレビューページにレビューを出し（下を参照）、エージェントが回答の最後に付ける行を出力する                                                                                                                                                                                                                              |

存在しない id を渡すと、近い id を出力してコード 1 で終了します。サブコンポーネントの名前（`list-item`）を渡したときは、それが載っている
コンポーネントの id を出力します。

## 変更をレビューする {#reviewing-a-change}

`review create` は、開発サーバーのレビューページ（`?path=/review/`）に、選んだストーリーのレビューを出します。レビューでは、ストーリーの
グループごとに、見出しと、そのグループが重要な理由と、ストーリーのライブプレビューが並びます。エージェントは、見た目を変えた後
（`stories changed` から始めて）や、ストーリーを見せてほしいと頼まれたときに `review create` を呼び、回答の最後にページへのリンクを
付けます。

```sh
bunx soroe tools review create --input '{
  "title": "Primary button color",
  "description": "New **primary** color for `Button`.",
  "changedFiles": ["src/Button.tsx"],
  "collections": [
    { "title": "Buttons", "rationale": "The changed component.", "storyIds": ["components-button--primary"] }
  ]
}'
```

ページでストーリーをクリックすると、そのストーリーが開き、レビューを順にたどる・戻る・終えるためのバーが出ます。
開発サーバーはレビューをメモリに保持します。新しいレビューが届いたときは、**更新**のバナーを押すと表示されます。その後にファイルが変わった
レビューには、内容が古いかもしれないという表示と、作り直しをエージェントに頼むためのコピーできるプロンプトが出ます。インデックスにあるストーリーのものでは
ない id（ドキュメントページの id や推測で書いた id）を渡すと拒否され、表示中のレビューは変わりません。

## ストーリーを調べる {#inspecting-a-story}

`inspect` ツールは soroe 独自のものです（Storybook にはありません）。どれも、`soroe test` と同じくヘッドレス Chrome で
1 つのストーリーを描画し（ローダーと `play` も含む）、その結果を出力します。人が画面を見なくても、エージェントが
自分の作業を確かめられます。

| ツール               | 出力                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| `inspect dom`        | ストーリーがページに出した HTML。インデント付き（フォームの項目は今の値を示す）                         |
| `inspect a11y-tree`  | アクセシビリティツリー。`getByRole` で探すときと同じロール・名前・状態（`- textbox "Email" [invalid]`） |
| `inspect screenshot` | ストーリーの範囲の PNG。`--path`（または一時フォルダ）に保存。MCP では画像そのもの                      |

3 つとも `--storyId`（必須）を取ります。ストーリーを書かずに別の状態を試すには `--args '{"disabled":true}'` と
`--globals '{"theme":"dark"}'` を、表示サイズを変えるには `--viewport 375x667` を付けます。呼び出すたびに、まずカタログを
ビルドします（小さなカタログで約 1 秒）。

```sh
bunx soroe tools inspect a11y-tree --storyId patterns-loginform--invalid-submit
bunx soroe tools inspect screenshot --storyId components-button--primary --viewport 375x667
```

## 合成したカタログ {#composed-catalogs}

カタログが[ほかのカタログを合成している](../sharing/composition.md)とき、`docs list` はそれぞれをタイトルと id の下に
並べます。自分のカタログは `local` です。`docs show` と `docs show-story` は、`--storybookId <id>` でその中の 1 つから
読みます（同じ指示がそのまま使えるように、名前は Storybook のものです）。

```sh
bunx soroe tools docs show --id button --storybookId design
```

`--storybookId` を付けなければ `local` を読みます。`local` に無く、ほかのカタログの 1 つだけにある id は、注記付きでそのカタログから表示します。
ツールが読むのは相手のカタログが公開している[マニフェスト](./manifests.md)なので、マニフェスト無しでビルドされたものや
ログインが必要なものは、内容の代わりに、カタログの名前と読めない理由が出ます。

## オプション {#options}

| オプション                | 働き                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `--cwd <path>`            | カタログのプロジェクトのフォルダ（既定は現在のフォルダ）                                         |
| `-c, --config-dir <path>` | プロジェクトの中の、設定が入ったフォルダ（[CLI](../api/cli.md#a-config-folder)）                 |
| `-p, --port <number>`     | `stories preview` と `review create` が使う、起動中の開発サーバーのポート（既定は設定の `port`） |
| `--input <object>`        | ツールの引数を 1 つの JSON オブジェクトで渡す。`--key value` のフラグが優先される                |
| `--json`                  | Markdown ではなく、結果のデータを JSON で出力する                                                |
| `-o, --output <path>`     | 結果を標準出力ではなくファイルに書く                                                             |
| `-h, --help`              | ツールの一覧を表示する。ツールを付けると、その説明と引数を表示する                               |

フラグの値は、JSON として読めるなら JSON として扱います（`--withStoryIds true` は真偽値）。文字列を取る引数は例外です
（`--id 123` は id `"123"`）。

開発サーバーの [MCP エンドポイント](./mcp.md)にも同じツールがあります。[エージェントスキル](./skills.md)はこれらの
ツールをいつ実行するかをエージェントに伝えます。

**Storybook との違い**: `--attach` オプションはありません。ツールは常にプロジェクトを自分で読みます（`--port` は
開発サーバーの場所を示すだけです）。`stories` ツールは、ストーリーファイルの静的なインポートを
たどってストーリーを探します（Soroe が自分で読むので開発サーバーは不要）。Storybook は Vite のモジュールグラフに問い合わせます。レビューは開発サーバーのメモリに
あるので、`soroe dev` を再起動すると消えます。`docs list` は、各コンポーネントのサブコンポーネントの名前も出力します（Storybook では `docs show` にだけ出ます）。`test run` は、Vitest ではなく Soroe 自身のランナー（ヘッドレス Chrome）で
ストーリーを実行するため、カバレッジの要約と未処理エラーの節はありません。コンソールへの出力は表示します。アクセシビリティ違反には axe の `help` の文と
影響度が出て、要素ごとのメッセージは出ません。

<!-- translated from: 3b5c5802b456 -->
