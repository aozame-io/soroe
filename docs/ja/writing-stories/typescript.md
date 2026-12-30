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

必須の props を meta もストーリーも渡していないと、型エラーになります。すべてのストーリーに必要な props は、meta の `args` に書いて
ください。`render` が args を読まないストーリーに `args` は要りません。そのストーリーの型を `StoryObj<typeof Button>` にすると、
どの args も省略できます。

props に無い args は、`satisfies Meta<ButtonProps & { note: string }>` のように meta の型に足します。ストーリーでも使えるようになります。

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

普段使っている型検査（`tsc --noEmit`、Bun 1.5 なら `bun check`）をそのまま実行してください。`.vue` や `.svelte` のように、バンドラーの
プラグインがコンパイルするファイルには、モジュールの宣言が必要です。[Vue](../get-started/frameworks/vue.md) と
[Svelte](../get-started/frameworks/svelte.md) のページを見てください。

Soroe のために `tsconfig.json` へ足す設定はありません。Bun は Soroe を TypeScript のソースのまま動かしますが、パッケージには型の宣言
（`.d.ts`）も入っていて、型検査が読むのは宣言のほうです。`lib` と `target` は何でもかまいません。`moduleResolution` は `bundler`・`node16`・
`nodenext` のどれでも動き、ストーリーを書くだけなら `@types/bun` も要りません。

<!-- translated from: 95f9bac65c93 -->
