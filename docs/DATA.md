# 外から来るデータの決まり

Soroe が外から受け取るデータは、[Valibot](https://valibot.dev/) のモデルで確かめ、**そのあとは確かめた値と型だけを使う**。
Valibot は `scripts/vendor/valibot.ts` に名前を書いた分だけを `vendor/valibot.js` に束ね、本体に入れて配る。

## 書き方

```ts nocheck
import { literal, object, picklist, variant, type InferOutput } from '#vendor/valibot.js';

import { StoryId } from '../model/names';
import { readJson } from '../model/read';
import { amount, shownText } from '../model/text';

const Opened = object({
  type: literal('opened'),
  id: StoryId,
  title: shownText('Title', { max: 500 }),
});
const Zoomed = object({
  type: literal('zoomed'),
  to: amount('Zoom', { min: 0.25, max: 4, whole: false }),
  from: picklist(['key', 'button']),
});
const Message = variant('type', [Opened, Zoomed]);
type Message = InferOutput<typeof Message>;

const message = readJson(Message, raw); // 合わなければ undefined
```

- **読むのは `src/shared/model/read.ts` から。** `readJson`（文字列）、`readBody`（リクエスト・レスポンス・ファイル）、`read`（もう値になっているもの） … **lint**
- **文字列と数には、ブランドと最小・最大を付ける。** `src/shared/model/text.ts` の `text`・`shownText`・`amount` で作る。
  Valibot の `string`・`number` は直に使わない … **lint**
- **決まった値にブランドは付けない。** `literal`・`picklist` で書く … レビュー
- **形がいくつかあるものは、目印（`type` など）で分ける。** `variant` で書き、読む側は目印で分ける。
  全部のキーを省略できる 1 つの形にしない … レビュー
- 型はモデルから出す（`InferOutput`）。同じ形を手で書かない。確かめたあとに `isRecord` や `as` で見直さない … レビュー
- いくつものモデルが使う名前（`StoryId` など）は `src/shared/model/names.ts`、1 つだけが使う名前はそのモデルの横に置く … レビュー

## 上限を超えたとき、合わないとき

Storybook から持ってきたカタログが、値 1 つのせいで開けなくなるのがいちばん困る。何の値かで分ける。

| 値                                       | 使うもの            | 合わないとき                                              |
| ---------------------------------------- | ------------------- | --------------------------------------------------------- |
| id・パス・名前など、ほかの処理が頼るもの | `text`              | その 1 件を受け取らない                                   |
| 見せるだけの文字（題・説明・エラーの文） | `shownText`         | 長すぎれば切って `…` を付ける。無ければ空。ほかは止めない |
| 設定の題（無ければ既定値がある）         | `cutText`           | 長すぎれば切って `…` を付ける                             |
| 項目を省略できる設定                     | `fieldsOf`          | その項目だけ捨てる                                        |
| 人が Soroe の画面や道具に打ち込むもの    | `text`              | 受け取らず、どの欄が何文字までかを返す                    |
| 数                                       | `amount`            | 受け取らない。省略できる値なら既定値（`fallback`）        |
| 見せるだけの数・おおよそでよい数         | `nearest`           | 上限か下限に寄せる。数でなければ決めた値                  |
| 一覧の中の 1 件                          | `listOf`・`tableOf` | その 1 件だけ捨てる                                       |

### 切った値・捨てた値は、必ず知らせる

使う人が書いたもの（設定ファイルなど）を黙って切ったり捨てたりしない。`cutText`・`fieldsOf`・`itemsOf`・`listOf`・`tableOf` は、何をしたかを
`src/shared/model/notes.ts` に書き残す。読む側は `noting` で受け取り、**ファイルの名前を付けて** 警告に出す … レビュー

```text
soroe.config.ts: title has 612 characters and was cut to 500
soroe.config.ts: refs.design.url was ignored: expected an address with https:// or a path, without spaces
```

- 設定ファイルは `loadConfig` が `notes` に集め、コマンドが 1 回だけ `tellNotes` で出す。設定は 1 つのコマンドで何度も読まれるので、
  `loadConfig` の中では出さない
- ストーリーのファイルの題・名前・説明は、`buildIndex` が切って `notes` で返す（`src/compile/indexer/shownTexts.ts`）。`index.json` を読む
  ブラウザーの側でも同じ上限で切るが、そこで切ると直す人に届かない。id は切る前の題から作り、リンクを変えない
- 値そのものは書かない。`env` などの秘密がログに残る。決まった言葉から選ぶ値（`logLevel` など）だけは、書いてよい
- 一覧の中の `false`・`null`・`undefined` は `[条件 && 'x']` の書き方なので、何も言わずに飛ばす

上限は、いま使われている長さより十分に大きくする。あふれた入力を止めるためのもので、書き方を縛るためのものではない。
長さは JavaScript の文字列の長さで数える（たいていの文字は 1、絵文字は 2）。

## 中まで見ないもの

利用者やアドオンが自由に決める値は、Soroe には正しい形が分からない。`unknown` のまま通し、Soroe が読む所だけを確かめる。

- ストーリーの `args`・`globals`・`parameters` の中身と、アドオンのイベントの引数
- 設定ファイルに書く関数・プラグイン・フレームワークの設定。モデルは形（関数か、配列か）までを見る

使う人に見せる型（`package.json` の `exports` から読める型）には、ブランドも Valibot の型も出さない。手で書いたふつうの型にして、
モデルの出力をそこへ渡す。モデルは、公開の型があるファイルとは別のファイルに書く（`src/shared/status/statusStore.ts` と `statusModel.ts`）。
混ざると `mise run test:types` が落ちる。ブランド付きの文字列は `string` としてそのまま渡せる。

## どこで読んでいるか

JSON と TOML の読み取りには、`src/` にも `packages/` にも残っていない。**`oxlint-suppressions.json` に足さない。**
lint が見つけるのは JSON と TOML の読み取りだけ。ブラウザーの側の入口は、次の所から読む … レビュー

| 入口                                     | 読む所                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| アドレスの引数                           | `src/ui/common/urlQuery.ts` の `managerQuery`・`previewQuery`                |
| 画面とキャンバスのあいだの `postMessage` | `src/shared/channel/channel.ts` の `listenTo…`（モデルは `channelModel.ts`） |
| 画面の設定（`localStorage`）             | `src/ui/manager/store.ts` の `store`。項目ごとのモデルの表がある             |
| ほかの `localStorage`                    | `src/ui/common/stored.ts` の `readStored`                                    |
| ページに書いてある設定                   | `src/ui/manager/pageConfig.ts` の `pageConfig`                               |
| 開発サーバーからのメッセージ             | `src/ui/manager/serverMessages.ts`                                           |

メッセージは、捨てると相手が待ち続ける。id やイベントの名前が合わないものだけを捨て、おまけの項目は落として先へ進む。

設定ファイル・CLI の引数・`.env` と環境変数は `src/shared/options/configModels.ts`・`src/server/cli/cliValues.ts`・`src/compile/frameworks/env.ts`。
`package.json` は `src/compile/bundler/packageJson.ts`（読む項目だけのモデルを `packageFile` に渡す）。Soroe が自分で書いて読み直すもの（コンパイルのキャッシュ、
別のプロセスへ渡す環境変数と引数）も、同じようにモデルで読む。キャッシュは、合わなければ作り直す。
AI 向けの道具（`soroe tools`・`/mcp`）の引数は、`defineTool`（`src/server/tools/toolset.ts`）に渡す引数の `model`。

`packages/` のアドオンは Soroe の `src/` を読めないので、npm の `valibot` を自分の `dependencies` に入れ、モデルを `src/model/` に置く
（`addon-baseline`・`addon-compose`・`addon-flow`・`addon-semantic-search`）。`text`・`amount` も、そこの `values.ts` に要る分だけ書く。`*.screen.json` と `*.flow.json` は
人が書くファイルなので、モデルに文を書いて、どこがどう違うかをエラーに出す。
