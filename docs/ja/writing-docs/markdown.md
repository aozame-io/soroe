# Markdown のページ

普通の Markdown ファイルもドキュメントページになります。コンパイラーを入れる必要はありません。Bun に組み込まれた Markdown
パーサーで描画します（GitHub の書き方に対応し、生の HTML は GitHub と同じように制限します）。

![ただの Markdown ファイルで書いた変更履歴。見出し、リスト、表のあるカタログのページとして表示されている](../../images/ja/markdown.webp)

既定では次の 2 つのパターンのファイルが対象です。

- `src/**/*.docs.md`: 普通はコンポーネントの隣に置く
- `docs/**/*.md`: ガイド向け

```text
src/components/Card.docs.md   → "components/Card", next to the Card stories
docs/getting-started.md       → "getting-started"
```

ストーリーと同じく、glob の最初のワイルドカードより前のフォルダ（`src/`、`docs/`）はタイトルに入りません。サイドバーでの
ページの名前は最初の見出しになります。

glob は `soroe.config.ts` の `docs` で変えられます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  docs: ['src/**/*.docs.md', 'src/**/*.mdx', 'guides/**/*.md'],
});
```

Markdown のページではストーリーやコンポーネントを描画できません。描画したいときは [MDX](./mdx.md) を使ってください。

<!-- translated from: 02aeb7696a7f -->
