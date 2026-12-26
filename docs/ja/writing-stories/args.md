# Args

args はストーリーの入力です。コンポーネントの props や、`render` 関数が必要とする値を入れます。args はシリアライズできる値で、
ストーリーをマウントし直さずに、コントロールパネルや URL から実行中に変えられます。

## ストーリー・meta・プロジェクトの args {#story-meta-and-project-args}

args は 3 つの段階からマージされます。キーごとに、後の段階が前の段階より優先されます。

1. プレビューファイルの `args` はプロジェクトのすべてのストーリーに適用されます。
2. meta の `args` はファイルのすべてのストーリーに適用されます。
3. ストーリーの `args` はそのストーリーだけに適用されます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  // Every story in this file starts with these
  args: { label: 'Button', size: 'medium' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// label: 'Button', size: 'medium', primary: true
export const Primary: Story = { args: { primary: true } };

// label: 'Button', size: 'small'
export const Small: Story = { args: { size: 'small' } };
```

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  // Rarely needed: args every story in the catalog gets
  args: { disabled: false },
};

export default preview;
```

## render 関数での args {#args-in-render-functions}

`render` は、args とストーリーのコンテキストを受け取ります。

```tsx file=src/components/ButtonPair.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

type Args = { firstLabel: string; secondLabel: string };

const meta: Meta<Args> = {
  title: 'Components/ButtonPair',
  args: { firstLabel: 'Back', secondLabel: 'Next' },
  render: ({ firstLabel, secondLabel }) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button label={firstLabel} />
      <Button label={secondLabel} primary />
    </div>
  ),
};

export default meta;
export const Default: StoryObj<Args> = {};
export const Finish: StoryObj<Args> = { args: { secondLabel: 'Finish' } };
```

## ストーリーの中から args を変える {#changing-args-from-inside-a-story}

自分の状態の変化を知らせるコンポーネント（チェックボックス、ダイアログ）は、`@soroe/soroe/preview-api` の `useArgs` で args に
書き戻せます。コントロールパネルの表示も、書き戻した値に変わります。

```tsx file=src/components/Checkbox.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { useArgs } from '@soroe/soroe/preview-api';

type Args = { label: string; checked: boolean };

const meta: Meta<Args> = {
  title: 'Components/Checkbox',
  args: { label: 'Subscribe', checked: false },
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <label>
        <input
          type="checkbox"
          checked={args.checked}
          onChange={(event) => {
            updateArgs({ checked: event.target.checked });
          }}
        />
        {args.label}
      </label>
    );
  },
};

export default meta;
export const Default: StoryObj<Args> = {};
```

## 複雑な値へのマッピング {#mapping-to-complex-values}

URL に入れるために、args はシリアライズできる必要があります。そうでない値（要素、アイコン、クラスのインスタンス）は、
`options` にキーを並べ、`mapping` で値に変えます。

```tsx file=src/components/IconButton.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { label: string; icon: React.ReactNode };

const meta: Meta<Args> = {
  title: 'Components/IconButton',
  args: { label: 'Star', icon: 'none' },
  argTypes: {
    icon: {
      options: ['none', 'star', 'heart'],
      mapping: { none: null, star: <span aria-hidden>★</span>, heart: <span aria-hidden>♥</span> },
      control: 'select',
    },
  },
  render: ({ label, icon }) => (
    <button type="button">
      {icon} {label}
    </button>
  ),
};

export default meta;
export const Default: StoryObj<Args> = {};
export const WithStar: StoryObj<Args> = { args: { icon: 'star' } };
```

## URL の args {#args-in-the-url}

変更した args は Storybook と同じ `key:value;key:value` の形式で `args` クエリパラメーターに入るので、リンクから同じ表示を
再現できます（`?path=/story/components-button--primary&args=label:Hello;primary:!false`）。真偽値は `!true` / `!false`、
`!null` と `!undefined` はその値、色は `!hex(f00)`、入れ子の値は `obj.key:value` と `list[0]:value` です。安全のため、URL から
読み戻すのは単純な値（文字と数字、空白、`-` と `_`、数値、真偽値、日付、色）だけです。文字はどの言語のものでも使え、日本語と中国語の句読点やかっこも
読み戻します（`label:カートに入れる` など。_0.1.0-alpha.9 より後_）。

**Storybook との違い**: Storybook が読み戻す文字は、A から Z までのアルファベットだけです。

URL から読んだ値は `argTypes` の型に変換します。型が無ければ、ストーリー自身の値の型に合わせます。`label` が文字列なら、
`label:2026` は文字列の `'2026'` になります。

## コールバックの args {#callback-args}

`onClick` のような関数は `@soroe/soroe/test` の `fn()` で作ったスパイにします。呼び出しは
[アクション](../essentials/actions.md)パネルに並び、[play 関数](./play-function.md)で検証できます。スパイは描画のたびに
リセットされます。

<!-- translated from: 1c17009b844f -->
