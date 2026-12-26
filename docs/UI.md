# 画面の部品の決まり

Soroe の画面（マネージャーとプレビュー）の部品は `packages/ui`、アイコンは `packages/icons` にある。どちらも `package.json` の
無いただのフォルダで、パッケージとしては出さず、本体の中に入れて配る。

アプリで使う部品は [Najimu](https://github.com/aozame-io/najimu)（npm の `@najimu/*`）にある。前は `@soroe/ui` という名前でここにあり、
2026-12-26 に、Soroe の画面が使う分だけを残して引っ越した。**画面に要る部品はここに足し、アプリのための部品は Najimu に足す。**

行の終わりの太字は、その決まりを確かめるもの。「レビュー」のほかは、破ると CI で落ちる。例外が要るときは
`stylelint-disable-next-line <ルール> -- <理由>` と、必ず理由を書く。

## 値

- 色・文字の大きさと太さ・余白・角丸・影・重なり順・動きの長さは、トークン（`packages/ui/src/tokens/`）で書く … **Stylelint**
- `--soroe-base-*` を部品や画面から使わない … **Stylelint**
- 無い名前のトークンを使わない、トークンをほかの場所で上書きしない … **Stylelint**
- TypeScript から付ける `style` にも、色や大きさを直に書かない（ボタンの位置を測って開く一覧の座標だけは別） … **boundary.test.ts**
- 使い道で選ぶ。色が同じでも、入力欄に `--soroe-button-bg` を使わない … **レビュー**

幅や高さは、その部品にしか無い寸法（ダイアログの幅など）なら直に書いてよい。

## CSS

- スタイルは `*.module.css` に書く。ふつうの CSS は、トークンと、画面とプレビューのページの土台（`styles.css` の 2 つ）だけ … **Stylelint**
- `:global` を使わない。Docs のページの文字の決まりが `sb-unstyled` の中を避けるときだけは別 … **Stylelint**
- TypeScript で使うクラスは CSS にあり、CSS のクラスはどこかで使う … **`mise run lint:css`**
- ほかの部品の中身を、外から CSS で変えない。変え方が要るなら、部品に引数を足す … **レビュー**
- 右と左を書かない。`margin-left` でなく `margin-inline-start` … **Stylelint**

## 色と文字

- 読む文字と背景の明るさの比は 7:1 以上。`--soroe-accent` の文字だけは 4.5:1 以上。ライトとダークの両方で … **tokens.test.ts**
- 入力欄の枠・スイッチ・フォーカスの線は、まわりと 3:1 以上の差を付ける … **tokens.test.ts**
- 12px より小さい文字を使わない … **tokens.test.ts**
- 書体は `--soroe-font`・`--soroe-font-mono` で指定する。英字は同梱の Geist、日本語と中国語は端末のフォント … **Stylelint**
- 太さは 400 と 600 の 2 つ。英字の 700 は漢字より重く見える … **レビュー**
- 薄く見せたいときは `--soroe-text-muted`。`opacity` は使えない状態（disabled）だけ … **レビュー**
- 色だけで伝えない。文字かアイコンを添える … **レビュー**
- 成功・警告・失敗の色を、飾りに使わない … **レビュー**

## 操作

- キーボードだけで使える。ARIA の手引き（APG）にある部品は、そのとおりのキーで動く … **tests/ui と E2E**
- フォーカスの位置は 2px 以上の線（`outline`）で見せる。影や色だけにすると、ハイコントラストで消える … **レビュー**
- 押せるものは 24px 四方以上 … **E2E の axe**
- 背景と影が消えるハイコントラストでも、入・切や選んだものが分かる（`@media (forced-colors: active)`） … **レビュー**
- アイコンだけのボタンには名前（`aria-label`）を付ける … **E2E の axe**
- 動きの長さは `--soroe-motion-*`。動きを減らす設定（`prefers-reduced-motion`）では全部 0 になる … **Stylelint**
- 動かすのは、どこから来てどこへ行ったかを伝えるときだけ。ホバーや押した色、読み込んだだけの画面は動かさない … **レビュー**
- Storybook と同じ機能は、同じ場所に同じ名前で置く。絵と配色は Soroe のものにする … **レビュー**
- 探すときは、全角と半角・大文字と小文字・ひらがなとカタカナ・`é` と `e` を同じとみなす。「が」と「か」や、インドの文字の母音の記号は、違う字とみなす … **tests/oracles/catalog/search.test.ts**

画面全体のアクセシビリティは [ACCESSIBILITY.md](ACCESSIBILITY.md) にある。

## 境目

- `packages/ui` は `src/`（本体）を読まない。設定・通信・保存を持たない … **boundary.test.ts・`mise run lint:arch`**
- 本体は `#ui`・`#icons` の別名から読む … **`mise run lint:arch`**
- 画面は、この部品で作る。`<button>` や `<input>` をじかに書かない。じかに書くときは理由を添える（サイドバーの行のように、何千も描く所） … **oxlint**
- 配るので、画面が使わない部品を置かない … **uiShipped.test.ts**
