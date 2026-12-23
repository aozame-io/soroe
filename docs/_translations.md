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
- 画面写真と動画は、その言語の画面で撮ったもの（`docs/images/ja/`・`docs/images/zh/` の同じ名前。画像は `.webp`、動画は `.mp4`）を
  指し、説明（alt・aria-label）も訳す。英語のページが `.png` を指している画像も、訳のページでは同じ名前の `.webp` になる。
  撮り直しは `mise run docs:screenshots -- features videos`（scripts/screenshots/features.ts・videos.ts）
- 「Not yet supported:」「Differs from Storybook:」は、日本語では「**未対応**」「**Storybook との違い**」、
  中国語では「**尚未支持**」「**与 Storybook 的区别**」

## 日本語の推敲（yomiyasu）

日本語の訳は、[yomiyasu](https://github.com/nanaism/yomiyasu) で整えてから出す。スキルは `.claude/skills/yomiyasu` に入れてあり、
Claude Code なら `/yomiyasu docs/ja/faq.md` で呼べる。ほかのエージェントや人は、同じフォルダの `SKILL.md` を読む。

1. 新しく訳したページは英語のページを資料（`--material`）に、直したページは直す前の日本語を原文（`--source`）にする
2. 直した文だけを推敲する。関係のない段落まで書き換えると、並行して進むほかの PR とぶつかる
3. 文書の種類は `manual`、立場は `説明`。書き終えたら `mise run docs:ja` で、main から変えたページをまとめて検査する。
   読みにくいかもしれない所と、直す前や英語から意味が変わったかもしれない所が並ぶので、1 つずつ読んで決める

候補は見直すきっかけで、0 件にするのが目的ではない。ぶつかったときは、意味、英語の原文、このページの「書き方」の順に優先する。
コード・見出しの id・リンク・印・`**未対応**` などのラベルは、yomiyasu の候補に出ても変えない。

次の書き方は、全ページでそろえる。上の 2 つは `mise run lint:ja` が CI で調べ、当たれば落ちる。表記は
`.yomiyasu-words/flag-patterns.txt` に足せる。

- 「ブラウザー」「サーバー」「フォルダ」と書く
- 一覧やコードの前の文は「:」で終えず、「次のとおりです。」のように文で終える。「ラベル: 説明」の形の項目はそのままでよい
- 短い主題のあとに、息継ぎのためだけの「、」を打たない（「`play` は、」より「`play` は」）

スキルの版を上げるときは、yomiyasu のリリースの `skills/yomiyasu` でフォルダごと置き換える（今は 3.6.0）。中身は手で直さない。

## Soroe UI の props の表

`docs/ui/` の `<!-- props: … -->` は、部品のソースのコメント（英語）から表になる。印は原文のまま残し、説明の訳は
`packages/ui-catalog/texts/` の `propsJa.ts` と `propsZh.ts` に、英語の説明をキーにして書く（カタログの表も使う）。無い説明は英語のまま出て、
`mise run docs:translated` に並ぶ。

## 言語を足すとき

`site/locales.ts` の `LOCALES` に 1 つ足し、`docs/<キー>/` に全ページの訳と `README.md`（目次）を置く。
