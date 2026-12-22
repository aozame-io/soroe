# 訳（docs/ja・docs/zh）の決まり

英語（`docs/` の直下）が原文で、日本語は `docs/ja/`、簡体字中国語は `docs/zh/` に同じパスで置く。サイト（`site/`）は
3 つの言語を切り替えて表示する。

## 原文を足した・直したとき

1. `mise run docs:translated` で、まだ無い訳と古くなった訳が並ぶ
2. 訳を直し、`mise run docs:translated -- docs/ja/faq.md docs/zh/faq.md` で「今の原文から訳した」印を付ける。
   印はページの最後のコメントで、手では書かない
3. `mise run site:build` で、コード・見出し・目次が原文と揃っているかを確かめる

訳が間に合わなくても、サイトのビルドは落ちない。古い訳のページには、英語版へのリンクを付けた知らせが出る。
ページを足したときは、`docs/README.md` と同じ行を `docs/ja/README.md` と `docs/zh/README.md` にも足す。
Soroe UI のページ（`docs/ui/`）は Soroe とは別のサイトとして見せるので、目次も `docs/ui/README.md`（訳は
`docs/ja/ui/README.md` と `docs/zh/ui/README.md`）に分けてある。

## 書き方

- **コードは訳さない。** コメントも含めて原文と 1 文字も変えない（違うと落ちる）。例のコードは原文のページでだけ試験する
- **見出しには原文と同じ id を付ける**（目次の `README.md` には要らない）。 `## 設定 {#configuration}` のように、英語の見出しから作られる id（GitHub と同じ作り方）を書く。
  ほかのページからの `#…` のリンクと、言語を切り替えたときの位置を保つため（違うと落ちる）
- リンク先は、同じ言語のページを指す（`./faq.md` のまま）。`docs/` の外と開発者向けのページへは `../` が 1 つ増える
- 画面の言葉（パネル・ボタン・メニューの名前）は、カタログの UI の訳（`src/client/locales/`）と同じ言葉にする。
  Storybook から来た人が探せるように、機能のページの題名には英語も添える（「コントロール（Controls）」）
- 「Not yet supported:」「Differs from Storybook:」は、日本語では「**未対応**」「**Storybook との違い**」、
  中国語では「**尚未支持**」「**与 Storybook 的区别**」

## Soroe UI の props の表

`docs/ui/` の `<!-- props: … -->` は、部品のソースのコメント（英語）から表になる。印は原文のまま残し、説明の訳は
`site/ui/propsJa.ts` と `site/ui/propsZh.ts` に、英語の説明をキーにして書く。無い説明は英語のまま出て、
`mise run docs:translated` に並ぶ。

## 言語を足すとき

`site/locales.ts` の `LOCALES` に 1 つ足し、`docs/<キー>/` に全ページの訳と `README.md`（目次）を置く。
