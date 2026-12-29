# タグ

タグはストーリーとドキュメントページに付けるラベルです。項目が出る場所を決める組み込みのタグがあり、自分のタグを足して
ストーリーをまとめたり、絞り込んだり、隠したりできます。

## タグを付ける {#applying-tags}

タグはプレビューファイル、meta、ストーリーに書けます。タグは外側から内側へ足されていき、`!` を付けたタグは外側の段階から
継承したタグを取り除きます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  // Every story in this file: a docs page, and the custom "stable" tag
  tags: ['autodocs', 'stable'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Still built, but left out of tests
export const Experimental: Story = { tags: ['!test', 'experimental'] };

// Only for tests: not listed in the sidebar
export const ManyButtons: Story = { tags: ['!dev'] };
```

## 組み込みのタグ {#built-in-tags}

| タグ       | 付け方             | 効果                                                                                           |
| ---------- | ------------------ | ---------------------------------------------------------------------------------------------- |
| `dev`      | 既定ですべてに付く | カタログのサイドバーに出る。`!dev` で外すと隠れる                                              |
| `test`     | 既定ですべてに付く | `soroe test`、Vitest、bun test で実行する。`!test` で外す                                      |
| `manifest` | 既定ですべてに付く | AI エージェント向けの[マニフェスト](../ai/manifests.md)に載る。`!manifest` で外す              |
| `autodocs` | 自分で付ける       | コンポーネントのドキュメントページを生成する（[Autodocs](../writing-docs/autodocs.md)）        |
| `play-fn`  | 自動で付く         | ストーリーに play 関数がある                                                                   |
| `test-fn`  | 自動で付く         | `.test()` で書いたテスト（[CSF Factories](./csf-factories.md)）                                |
| `!visual`  | 自分で付ける       | ビジュアルテストでストーリーを飛ばす（[ビジュアルテスト](../writing-tests/visual-testing.md)） |

すべてのストーリーにドキュメントページを作るには、プレビューファイルに `autodocs` を足します。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = { tags: ['autodocs'] };

export default preview;
```

## タグで絞り込む {#filtering-by-tag}

![絞り込みの欄の横で開いたタグのフィルター。組み込みのフィルターとプロジェクトのタグが、件数と「除外」ボタン付きで並んでいる](../../images/ja/tag-filter.webp)

サイドバーの絞り込みの欄の隣のボタンに、すべてのタグが並びます。タグをクリックするとそのタグの付いた項目だけが表示され、除外すると
その項目が隠れます。組み込みの絞り込み「ドキュメント」「Play」「テスト」は、ドキュメントページ、play 関数のあるストーリー、
テストを選びます。選択は URL に書かれます（`tags=stable;!experimental`）。

## タグを設定する {#configuring-tags}

`soroe.config.ts` の `tags` オプションで、タグごとの動作を決めます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  tags: {
    // Hidden by the sidebar filter until someone includes it
    experimental: { defaultFilterSelection: 'exclude' },
    // Never in the sidebar or on docs pages, and not offered in the filter
    internal: { hideFromSidebar: true, hideFromAutodocs: true, hideFromFilterPanel: true },
  },
});
```

| オプション               | 効果                                                                     |
| ------------------------ | ------------------------------------------------------------------------ |
| `defaultFilterSelection` | `'include'` か `'exclude'`: URL で何も選ばれていないときの絞り込みの状態 |
| `hideFromSidebar`        | タグの付いた項目を一覧に出さない。絞り込みでも戻せない                   |
| `hideFromAutodocs`       | タグの付いたストーリーを、生成するドキュメントページから外す             |
| `hideFromFilterPanel`    | 絞り込みのメニューにタグを出さない                                       |

テストもタグで絞り込めます。`@soroe/soroe/vitest` と `@soroe/soroe/bun-test` は `tags: { include, exclude, skip }` を取ります
（[Vitest と bun test](../writing-tests/integrations/vitest.md)）。

<!-- translated from: 6f7ec9df8715 -->
