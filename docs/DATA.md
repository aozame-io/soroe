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

- **読むのは `src/model/read.ts` から。** `readJson`（文字列）、`readBody`（リクエスト・レスポンス・ファイル）、`read`（もう値になっているもの） … **lint**
- **文字列と数には、ブランドと最小・最大を付ける。** `src/model/text.ts` の `text`・`shownText`・`amount` で作る。
  Valibot の `string`・`number` は直に使わない … **lint**
- **決まった値にブランドは付けない。** `literal`・`picklist` で書く … レビュー
- **形がいくつかあるものは、目印（`type` など）で分ける。** `variant` で書き、読む側は目印で分ける。
  全部のキーを省略できる 1 つの形にしない … レビュー
- 型はモデルから出す（`InferOutput`）。同じ形を手で書かない。確かめたあとに `isRecord` や `as` で見直さない … レビュー
- いくつものモデルが使う名前（`StoryId` など）は `src/model/names.ts`、1 つだけが使う名前はそのモデルの横に置く … レビュー

## 上限を超えたとき、合わないとき

Storybook から持ってきたカタログが、値 1 つのせいで開けなくなるのがいちばん困る。何の値かで分ける。

| 値                                       | 使うもの            | 合わないとき                                              |
| ---------------------------------------- | ------------------- | --------------------------------------------------------- |
| id・パス・名前など、ほかの処理が頼るもの | `text`              | その 1 件を受け取らない                                   |
| 見せるだけの文字（題・説明・エラーの文） | `shownText`         | 長すぎれば切って `…` を付ける。無ければ空。ほかは止めない |
| 人が Soroe の画面や道具に打ち込むもの    | `text`              | 受け取らず、どの欄が何文字までかを返す                    |
| 数                                       | `amount`            | 受け取らない。省略できる値なら既定値（`fallback`）        |
| 一覧の中の 1 件                          | `listOf`・`tableOf` | その 1 件だけ捨てる                                       |

上限は、いま使われている長さより十分に大きくする。あふれた入力を止めるためのもので、書き方を縛るためのものではない。
長さは JavaScript の文字列の長さで数える（たいていの文字は 1、絵文字は 2）。

## 中まで見ないもの

利用者やアドオンが自由に決める値は、Soroe には正しい形が分からない。`unknown` のまま通し、Soroe が読む所だけを確かめる。

- ストーリーの `args`・`globals`・`parameters` の中身と、アドオンのイベントの引数
- 設定ファイルに書く関数・プラグイン・フレームワークの設定。モデルは形（関数か、配列か）までを見る

使う人に見せる型（`package.json` の `exports` から読める型）には、ブランドも Valibot の型も出さない。手で書いたふつうの型にして、
モデルの出力をそこへ渡す。モデルは、公開の型があるファイルとは別のファイルに書く（`src/status/statusStore.ts` と `statusModel.ts`）。
混ざると `mise run test:types` が落ちる。ブランド付きの文字列は `string` としてそのまま渡せる。

## まだモデルになっていない所

前からある読み方は `oxlint-suppressions.json` の `outside-data/read-with-model` に数がある。**減らすだけで、増やさない。**
lint が見つけるのは JSON と TOML の読み取りだけなので、次の入口は人が見る: 環境変数、CLI の引数、URL の引数、`postMessage`、
`import()` で読む設定ファイル。
