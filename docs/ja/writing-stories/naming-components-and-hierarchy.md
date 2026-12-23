# コンポーネントの名前と階層

サイドバーはストーリーのタイトルから作ったツリーです。タイトルはスラッシュで区切ったパスで、
`Design System/Forms/TextField` なら、TextField コンポーネントを Design System の節の Forms グループに置きます。

## タイトルを明示する {#explicit-titles}

meta に `title` を書きます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Design System/Actions/Button',
  component: Button,
  args: { label: 'Button' },
} satisfies Meta<typeof Button>;

export default meta;
export const Primary: StoryObj<typeof meta> = { args: { primary: true } };
```

ストーリーファイルは実行せずにインデックスするので、タイトルは文字列リテラルで書く必要があります。

## 自動タイトル {#automatic-titles}

`title` が無ければ、Storybook と同じ方法で、ファイルのパスから決めます。一致した `stories` の項目のフォルダ
（`'src/**/*.stories.tsx'` のような glob なら、最初のワイルドカードより前の部分。ここでは `src/`）からの相対パスで、
`.stories.*` の接尾辞を除き、大文字と小文字はそのまま使います。フォルダと同じ名前のファイルと `index` という名前のファイルは、
フォルダの名前になります。

```text
src/components/Card.stories.tsx          → components/Card
src/components/Card/Card.stories.tsx     → components/Card
src/components/Button/index.stories.tsx  → components/Button
```

サイドバーには、パスの各部分が書かれたとおりに出ます（`Components` ではなく `components`）。別の表記にしたいときは `title` を書いて
ください。フォルダのタイトルに共通の接頭辞を付けるには、Storybook と同じく、`stories` の項目をオブジェクトで書きます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: [
    { directory: 'src/components', files: '**/*.stories.tsx', titlePrefix: 'Design System' },
  ],
});
```

`src/components/Button.stories.tsx` のタイトルは `Design System/Button` になります。ファイルに書いたタイトルにも
（`title: 'Button'` は `Design System/Button`）、MDX のページの `<Meta title>` にも接頭辞が付きます。`files` の既定は
`'**/*.@(mdx|stories.@(js|jsx|mjs|ts|tsx))'` です。ファイルのタイトルは、一致する最初の項目で決まります。

## ストーリーの名前 {#story-names}

ストーリーの名前はエクスポート名を単語に分けたものです。`Primary` は「Primary」、`WithLongLabel` は「With Long Label」に
なります。変えるには `name` を書きます。

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserList } from './UserList';

const meta = { component: UserList } satisfies Meta<typeof UserList>;
export default meta;

export const Empty: StoryObj<typeof meta> = {
  name: 'No users yet',
  args: { users: [] },
};
```

## id と URL {#ids-and-urls}

どのストーリーにも、`design-system-actions-button--primary` のように、
タイトルとエクスポート名を小文字にしてダッシュでつないだ id があります。サイドバーのリンクと `?path=/story/<id>` の URL がこれを使います。`name` で名前を
変えても id は変わりませんが、エクスポート名やタイトルを変えると変わります。コンポーネントを別の場所へ移しても URL を保つには、meta に
`id` を書いてください。

id の規則は ASCII 以外のエクスポート名の扱いも含めて Storybook と同じなので、既存のリンクはそのまま使えます。

## ルート・グループ・並び順 {#roots-groups-and-order}

タイトルの最初の区切りまでが**ルート**です。ルートは節の見出しにも普通のフォルダにもでき（`sidebar.showRoots`）、サイドバーの
並び順は `storySort` で決められます。どちらも[サイドバーと URL](../configure/sidebar-and-urls.md)で説明しています。

Storybook と同じく、ドキュメントページが 1 つあるだけのコンポーネントと、コンポーネントと同じ名前のストーリーが 1 つあるだけの
コンポーネント（`Components/Button` の `Button`）は、サイドバーでは階層を作らず、そのページやストーリーとして表示されます。

<!-- translated from: ec355be5b47f -->
