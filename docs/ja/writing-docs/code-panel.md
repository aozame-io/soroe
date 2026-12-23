# コードパネル

アドオンパネルの**コード**タブと、ドキュメントページのストーリーの下の「コードを表示」は、ストーリーのソースを色分けと
行番号付きで表示します。

![ボタンのストーリーの下のコードパネル。ストーリーの JSX と「コピー」ボタンがある](../../images/ja/code-panel.webp)

## 表示される内容 {#what-is-shown}

既定（`type: 'auto'`）では、`render` 関数を持たないストーリーには、現在の args から生成したマークアップ
（`<Button label="Save" primary />` など）を表示し、コントロールを変えるとマークアップも変わります。`render` 関数を持つストーリーと、
マークアップを生成できないレンダラーでは、ファイルに書かれたとおりのストーリーを表示します。表示する内容は `parameters.docs.source` で
変えられます。

| キー        | 意味                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| `code`      | この文字列をそのまま表示する                                                                                  |
| `type`      | `'code'`（書いたとおりのソース）、`'dynamic'`（現在の args から生成）、`'auto'`                               |
| `transform` | 表示する内容を書き換える `(code, context) => string`。非同期でもよい                                          |
| `language`  | 色分けとラベルの言語（既定 `tsx`）                                                                            |
| `format`    | `false` で、元のインデントを残す                                                                              |
| `dark`      | `true` で、ドキュメントページのコードをダークテーマで表示する。`false` はライトテーマ（既定はページのテーマ） |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AsWritten: Story = {
  parameters: { docs: { source: { type: 'code' } } },
};

export const Simplified: Story = {
  args: { primary: true },
  parameters: {
    docs: {
      source: { transform: (code: string) => code.replaceAll('primary={true}', 'primary') },
    },
  },
};

export const HandWritten: Story = {
  parameters: {
    docs: { source: { code: '<Button label="Button" />', language: 'html' } },
  },
};
```

## タブを隠す {#hiding-the-tab}

コードタブを出さないようにするには、ストーリー・meta・プレビューで `parameters.docs.codePanel: false` を設定します。

<!-- translated from: 755c13d4b31f -->
