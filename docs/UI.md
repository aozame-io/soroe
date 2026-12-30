# 画面の部品の決まり

Soroe の画面（マネージャーとプレビュー）の部品・アイコン・トークンは、[Najimu](https://github.com/aozame-io/najimu)（npm の
`@najimu/*`）のもの。**写しを持たない。** 使う分だけを `scripts/vendor.ts` が `vendor/ui/` に束ね、本体の中に入れて配る。

## 部品を足す・直す

1. Najimu にある部品は、読む入口（`scripts/vendor/ui/` のファイル）に名前を足し、`mise run vendor` で束ね直す
2. `src/` からは別名で読む。JSX の画面は `#ui/jsx`、DOM の部品は `#ui`、ページを測る・描く道具は `#ui/rulers` などから
3. Najimu に無い、または直したいときは Najimu に頼む。待つあいだの一時しのぎは Soroe 側に置き、直った版が出たら消す
4. アイコンの絵は `#ui/drawings`。どの絵が「ストーリー」や「ドキュメント」かは `src/ui/common/icons.ts` が決める
5. アドオン（`packages/addon-*`）は `#ui` を読めないので、`@soroe/soroe/ui`（`src/ui.ts`）から読む。足りない部品は `src/ui.ts` に足す

束ねるときに変えることは 5 つある（理由は `scripts/vendor/najimu.ts`）。

- 名前の `najimu` を `soroe` に替える（`--soroe-*`・`.soroe-button`・`data-soroe-theme`）。ストーリーが別の版の Najimu を使っていても、
  プレビューの中でぶつからない
- `@layer` を外す。レイヤーの中の CSS は、ストーリーの `button { … }` に必ず負ける
- Preact は、Soroe が持つもの（`vendor/preact.js`）を使う
- 主色を紫に、灰色を青みのある Soroe の灰色に替える（`scripts/vendor/palette.css`）。Najimu の主色は墨、灰色は黄み寄り。
  オフホワイトのライトは、白いストーリーとまわりの画面を見分けるために、さらに濃い
- 文字・アイコン・ボタンと入力欄の高さを、Soroe の大きさ（`scripts/vendor/sizes.css`。本文 16px、補足 14px）に替える

## 決まり

行の終わりの太字は、その決まりを確かめるもの。「レビュー」のほかは、破ると CI で落ちる。例外が要るときは
`stylelint-disable-next-line <ルール> -- <理由>` と、必ず理由を書く。

### 値

- 色・文字の大きさと太さ・余白・角丸・影・重なり順・動きの長さは、Najimu のトークン（`--soroe-*`。`vendor/ui/tokens.css`）で書く … **Stylelint**
- `--soroe-base-*` を部品や画面から使わない … **Stylelint**
- 無い名前のトークンを使わない、トークンをほかの場所で上書きしない … **Stylelint**
- TypeScript から付ける `style` にも、色や大きさを直に書かない（ボタンの位置を測って開く一覧の座標だけは別） … **レビュー**
- 使い道で選ぶ。色が同じでも、入力欄に `--soroe-button-bg` を使わない … **レビュー**

幅や高さは、その部品にしか無い寸法（ダイアログの幅など）なら直に書いてよい。

### CSS

- スタイルは `*.module.css` に書く。ふつうの CSS は、トークンと、画面とプレビューのページの土台（`styles.css` の 2 つ）だけ … **Stylelint**
- `:global` を使わない。Docs のページの文字の決まりが `sb-unstyled` の中を避けるときだけは別 … **Stylelint**
- TypeScript で使うクラスは CSS にあり、CSS のクラスはどこかで使う … **`mise run lint:css`**
- Najimu の部品の中身を、外から CSS で変えない。変え方が要るなら、部品に引数を足すよう Najimu に頼む … **レビュー**

### 色と文字

- 読む文字と背景の明るさの比は 7:1 以上。`--soroe-accent` の文字だけは 4.5:1 以上。ライトとダークの両方で … **Najimu の試験**。
  Soroe の灰色の上では `tests/ui/base/palette.test.ts`
- 入力欄の枠・スイッチ・フォーカスの線は、まわりと 3:1 以上の差を付ける … **Najimu の試験**
- 12px より小さい文字を使わない（いちばん小さい `--soroe-text-s` は 14px） … **Najimu の試験**
- 書体は `--soroe-font`・`--soroe-font-mono` で指定する。英字は同梱の Geist、日本語と中国語は端末のフォント … **Stylelint**
- 太さは 400 と 600 の 2 つ。英字の 700 は漢字より重く見える … **レビュー**
- 薄く見せたいときは `--soroe-text-muted`。`opacity` は使えない状態（disabled）だけ … **レビュー**
- 色だけで伝えない。文字かアイコンを添える … **レビュー**
- 成功・警告・失敗の色を、飾りに使わない … **レビュー**

### 操作

- キーボードだけで使える。ARIA の手引き（APG）にある部品は、そのとおりのキーで動く … **Najimu の試験と E2E**
- フォーカスの位置は 2px 以上の線（`outline`）で見せる。影や色だけにすると、ハイコントラストで消える … **レビュー**
- 押せるものは 24px 四方以上 … **E2E の axe**
- 背景と影が消えるハイコントラストでも、入・切や選んだものが分かる（`@media (forced-colors: active)`） … **レビュー**
- アイコンだけのボタンには名前（`aria-label`）を付ける … **E2E の axe**
- 動きの長さは `--soroe-motion-*`。動きを減らす設定（`prefers-reduced-motion`）では全部 0 になる … **Stylelint**
- 動かすのは、どこから来てどこへ行ったかを伝えるときだけ。ホバーや押した色、読み込んだだけの画面は動かさない … **レビュー**
- Storybook と同じ機能は、同じ場所に同じ名前で置く。絵と配色は Soroe のものにする … **レビュー**

画面全体のアクセシビリティは [ACCESSIBILITY.md](ACCESSIBILITY.md) にある。

### 境目

- `@najimu/*` をじかに読まない。`#ui` の別名から読む … **`tests/ui/base/vendored.test.ts`**
- 画面は、この部品で作る。`<button>` や `<input>` をじかに書かない。じかに書くときは理由を添える（サイドバーの行のように、何千も描く所） … **oxlint**
- 配るので、画面が使わない部品を入口に置かない … **`tests/ui/base/vendored.test.ts`**
