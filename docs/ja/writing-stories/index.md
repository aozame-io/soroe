# ストーリーの書き方

ストーリーファイルはデフォルトエクスポート（meta）と、ストーリーごとの名前付きエクスポートを持つ ES モジュールです。この
ページでは、ファイルの各部分を順に説明します。それぞれの機能の詳細は下に挙げるページにあります。

## ストーリーファイルの置き場所 {#where-story-files-go}

既定では `src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}` と `stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}` を探します。
glob は `soroe.config.ts` の `stories` で変えられます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: ['src/**/*.stories.tsx', 'packages/*/src/**/*.stories.tsx'],
});
```

サイドバーを作るとき、ストーリーファイルは**実行せずに**読みます。そのためカタログはすぐに起動し、1 つのファイルに誤りがあっても
ほかのファイルは表示されます。この方法で読めるように、`title`、`tags`、`name`、`includeStories` / `excludeStories` は、
ファイルの中にリテラルで書いてください。

## デフォルトエクスポート {#the-default-export}

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  // Where the component appears in the sidebar (optional, see "Naming components")
  title: 'Components/Button',
  // The component the stories render, and that docs pages describe
  component: Button,
  // Args, parameters, decorators, loaders, tags... shared by every story below
  args: { label: 'Button', onClick: fn() },
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const Secondary: Story = {};

export const Large: Story = {
  name: 'Large size',
  args: { size: 'large', label: 'A large button' },
};
```

## 名前付きエクスポートがストーリーになる {#named-exports-are-stories}

名前付きエクスポートは、それぞれがストーリーになります。表示名はエクスポート名から決まり（`Primary`、`SecondaryAction` →
「Secondary Action」）、`name` で変えられます。ストーリーではないエクスポート（ヘルパー、テストデータ）は、meta の
`excludeStories` で除くか、`includeStories` でストーリーだけを選びます。どちらもエクスポート名の配列か正規表現です。

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserList } from './UserList';

export const sampleUsers = [
  { id: '1', name: 'Ada' },
  { id: '2', name: 'Grace' },
];

const meta = {
  component: UserList,
  excludeStories: /^sample/,
} satisfies Meta<typeof UserList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { users: [] } };
export const TwoUsers: Story = { args: { users: sampleUsers } };
```

## ストーリーのオブジェクトと関数 {#story-objects-and-functions}

ストーリーは、普通はオブジェクトです（CSF 3）。args を受け取る render 関数をエクスポートする古い書き方も使えます。

```tsx file=src/components/Legacy.stories.tsx
import type { Meta, Story } from '@soroe/soroe';

import { Button, type ButtonProps } from './Button';

const meta: Meta<ButtonProps> = { title: 'Legacy/Button', component: Button };
export default meta;

export const Basic: Story<ButtonProps> = (args) => <Button {...args} />;
Basic.args = { label: 'Function story' };
```

プレビューファイルからストーリーを組み立て、型もプレビューから決まるファクトリー形式もあります。
[CSF Factories](./csf-factories.md) を見てください。

## ほかのストーリーで使う {#using-one-story-in-another}

ストーリーは普通のオブジェクトなので、args を再利用できます。

```tsx file=src/components/Toolbar.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';
import * as ButtonStories from './Button.stories';

const meta = { title: 'Components/Toolbar', component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Toolbar: Story = {
  args: { label: 'unused' },
  render: () => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...ButtonStories.default.args} {...ButtonStories.Primary.args} label="Save" />
      <Button {...ButtonStories.default.args} label="Cancel" />
    </div>
  ),
};
```

## 次に読むページ {#read-next}

- [Args](./args.md): 入力、合成、URL の形式
- [Parameters](./parameters.md): 機能とアドオンの静的な設定
- [デコレーター](./decorators.md): ストーリーを包む要素、プロバイダー、コンテキスト
- [play 関数](./play-function.md): スクリプトによる操作
- [ローダー](./loaders.md): 描画前の非同期データ
- [タグ](./tags.md): ストーリーが出る場所
- [コンポーネントの名前と階層](./naming-components-and-hierarchy.md)
- [複数のコンポーネントのストーリー](./stories-for-multiple-components.md)
- [データとモジュールのモック](./mocking-data-and-modules/index.md)
- [CSF Factories](./csf-factories.md)
- [TypeScript](./typescript.md)

<!-- translated from: 8ec366c2e309 -->
