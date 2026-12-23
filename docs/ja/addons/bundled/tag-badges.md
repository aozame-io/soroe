# タグバッジ

tag-badges アドオンは[タグ](../../writing-stories/tags.md)をバッジで表示します。サイドバーの項目の横と、開いている
ストーリーやドキュメントページのツールバーに出ます。設定は、コミュニティ製アドオン `storybook-addon-tag-badges` と
同じものを読みます。

![Button の Legacy ストーリーの横に Deprecated のバッジが付いたサイドバー](../../../images/ja/tag-badges.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/tag-badges'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

function Button({ label }: { label: string }) {
  return <button type="button">{label}</button>;
}

const meta = {
  component: Button,
  args: { label: 'Button' },
  tags: ['version:1.2.0', 'new'],
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Legacy: Story = { tags: ['deprecated'] };
```

## 既定のバッジ {#default-badges}

| タグ                                  | バッジ                                       |
| ------------------------------------- | -------------------------------------------- |
| `new`                                 | New                                          |
| `alpha`、`beta`、`rc`、`experimental` | Alpha、Beta、Release candidate、Experimental |
| `deprecated`                          | Deprecated                                   |
| `outdated`                            | Outdated                                     |
| `danger`                              | Danger                                       |
| `code-only`                           | Code Only                                    |
| `version:*`、`v:*`                    | バージョン（1.0 未満は青緑）                 |

コンポーネントやグループのタグは、その下にあるストーリー・ドキュメントページ・テストのすべてに共通するものです。サイドバーは
項目ごとに、設定順で最初のバッジを 1 つだけ出します。ストーリー・ドキュメントページ・テストはコンポーネントにもう
出ているバッジを繰り返しません。コンポーネントとグループには、バッジが必ず出ます。ツールバーには開いている項目のバッジが
すべて出ます。

## 独自のバッジ {#custom-badges}

`.soroe/manager.ts` で `tagBadges` を設定します。タグには最初に一致した項目が使われるので、自分の項目は既定の前に
置いてください。

```ts file=.soroe/manager.ts
import {
  defaultConfig,
  type TagBadgeParameters,
} from '@soroe/soroe/addons/tag-badges/manager-helpers';
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  tagBadges: [
    {
      tags: { prefix: 'status' },
      badge: ({ getTagSuffix, tag }) => ({
        text: getTagSuffix(tag) ?? 'unknown',
        style: getTagSuffix(tag) === 'done' ? 'green' : 'orange',
        tooltip: { title: 'Design status', desc: 'Where the design stands' },
      }),
      display: { sidebar: [{ type: 'component', skipInherited: false }], toolbar: true },
    },
    ...defaultConfig,
  ] satisfies TagBadgeParameters,
  tagBadgesOptions: { compactSidebar: true },
});
```

- `tags`: 文字列（完全一致）、`RegExp`、または最初の `:` の前か後ろに一致させる `{ prefix }` / `{ suffix }`。
  `prefix` / `suffix` の文字列はその部分全体と一致する必要があります。
- `badge`: `{ text, shortText?, style?, tooltip? }`、または `{ tag, entry, context, getTagParts, getTagPrefix, getTagSuffix }`
  を受け取ってそれを返す関数。`style` はプリセット（`grey`、`green`、`turquoise`、`blue`、`purple`、`pink`、`red`、
  `orange`、`yellow`）か、キャメルケースの CSS プロパティです。`borderColor` は内側の縁取りになります。
- `display`: バッジを出す場所と、対象の項目の種類（`group`、`component`、`docs`、`story`、`test`）。`sidebar` は
  `true`、`false`、`{ type, skipInherited }` を、`toolbar` と `mdx` は `true`、`false`、種類を受け取ります。
- `tagBadgesOptions.compactSidebar`: サイドバーのバッジが `shortText` を出す幅 40 px の小さな形になります。
  全文はツールチップに出ます。
- `tagBadgesOptions.legacyTagIntersection`（既定は `true`）: コンポーネントやグループに、その下にあるものすべて（ドキュメント
  ページとテストも含む）に共通するタグを表示します。`false` にすると、Storybook 11 と同じく、ストーリーに共通するタグを表示します。

サイドバーのバッジは、サイドバーのオプション `renderLabel` と `renderAriaLabel` で描画しています。マネージャーファイルが
`renderLabel` を設定していなければ、アドオンが設定します。自分で設定する場合にバッジを残すには、その中で
`manager-helpers` の `renderLabel` / `renderAriaLabel` を呼んでください。

## ツールチップ {#tooltips}

`tooltip` のあるバッジはツールバーと MDX ページではボタンになります。文字列なら、ホバーかフォーカスの間だけ表示します。
オブジェクトなら、クリックで開くツールチップになり、`title`、`desc`、`links`（`{ title, href?, onClick? }` のリスト）を指定できます。
サイドバーのバッジにはツールチップがありません。

```ts nocheck
tooltip: {
  title: 'Design status',
  desc: 'Where the design stands',
  links: [{ title: 'Open the board', href: 'https://example.com/board' }],
}
```

## MDX ページで使う {#in-mdx-pages}

`MDXBadges` はストーリーファイルやストーリーのタグのバッジを、`CustomBadge` は自分で決めたバッジを表示します。

```mdx file=src/components/Button.mdx
import { Meta } from '@soroe/soroe/blocks';
import { CustomBadge, MDXBadges } from '@soroe/soroe/addons/tag-badges/manager-helpers';
import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

# Button <MDXBadges of={ButtonStories} />

## Legacy <MDXBadges of={ButtonStories.Legacy} />

<CustomBadge text="Draft" style="turquoise" />
```

`of` を省くと、`MDXBadges` はページが紐づいているファイルを使います。`display` の `mdx` の条件には `component`
（ストーリーファイル）と `story` を指定できます。バッジの設定はカタログの UI にあり、ページはそこからバッジを受け取るので、単独で開いた
ページ（`iframe.html`）には出ません。`onClick` だけのリンクは省かれます。

<!-- translated from: 61de3f787b9e -->
