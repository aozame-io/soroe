# TypeScript

Soroe は TypeScript で書かれていて、Bun はストーリーファイルを TypeScript のまま実行します。コンパイラーを設定する必要はありません。
ストーリーの型は `@soroe/soroe` パッケージにあります。

## CSF 3 のストーリーに型を付ける {#typing-csf-3-stories}

meta には `satisfies Meta<typeof Component>` を、ストーリーには `StoryObj<typeof meta>` を使います。TypeScript がすべての args を
コンポーネントの props と照合し、meta がすでに渡している必須の props も把握するので、ストーリーで繰り返す必要はありません。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' }, // `label` is required by Button and provided here
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// @ts-expect-error -- `size` only accepts 'small' | 'medium' | 'large'
export const Wrong: Story = { args: { size: 'huge' } };
```

`Meta<typeof Button>` を型注釈として書くこと（`const meta: Meta<typeof Button> = …`）もできますが、どの args を meta が渡しているかの情報は
失われます。

## コンポーネントの無いストーリー {#stories-without-a-component}

1 つのコンポーネント以外のものを描画するストーリーでは、args の型を自分で書きます。

```ts file=src/components/Banner.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { text: string; dismissible: boolean };

const meta: Meta<Args> = {
  title: 'HTML/Banner',
  args: { text: 'Welcome back', dismissible: false },
  render: ({ text, dismissible }) =>
    `<div role="status">${text}${dismissible ? ' <button>Dismiss</button>' : ''}</div>`,
};

export default meta;
export const Default: StoryObj<Args> = {};
export const Dismissible: StoryObj<Args> = { args: { dismissible: true } };
```

## ほかの型 {#other-types}

| 型                                             | 用途                                         |
| ---------------------------------------------- | -------------------------------------------- |
| `Preview`                                      | `.soroe/preview.ts` のデフォルトエクスポート |
| `Decorator`、`Loader` など（`LoaderFunction`） | ファイルの間で共有する関数                   |
| `StoryContext`、`PlayContext`                  | render・デコレーター・play のコンテキスト    |
| `ArgTypes`、`Args`、`Parameters`、`Globals`    | それぞれの部分に使う型                       |
| `UserConfig`                                   | `defineConfig()` が受け取るもの              |

[CSF Factories](./csf-factories.md) では、これらをすべてプレビューから推論するので、注釈は要りません。

## 型検査 {#type-checking}

普段使っている型検査（`tsc --noEmit`、Bun 1.5 なら `bun check`）をそのまま実行してください。

Soroe は TypeScript のソースのまま配られるので、型検査はそのソースをプロジェクトの設定で読みます。最新のライブラリの型、Bun の型、バンドラー向けのモジュール解決が必要です。Bun の型は `bun add -d @types/bun` で入れます。

```json
{
  "compilerOptions": {
    "lib": ["ESNext", "DOM"],
    "types": ["bun"],
    "module": "ESNext",
    "moduleResolution": "bundler"
  }
}
```

`lib` が `ES2022` のように古いときや `@types/bun` が無いときは、`node_modules/@soroe/soroe` の下のファイルでエラーが出ます。`skipLibCheck` を付けても消えません。

`.vue` や `.svelte` のように、バンドラーの
プラグインがコンパイルするファイルには、モジュールの宣言が必要です。[Vue](../get-started/frameworks/vue.md) と
[Svelte](../get-started/frameworks/svelte.md) のページを見てください。

<!-- translated from: 552d87aaac28 -->
