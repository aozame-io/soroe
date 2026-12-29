# ArgTypes

`argTypes` は args についての記述で、コントロールパネルでの編集方法と、ドキュメントページでの表示を決めます。meta・ストーリー・
プレビューのどれにでも書け、arg ごと・フィールドごとにマージされます。

| フィールド                   | 意味                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `control`                    | コントロールの種類、`{ type, min, max, step, presetColors, labels, accept }`、または隠すための `false` |
| `options`                    | `select`・`radio`・`check` コントロールで選べる値                                                      |
| `mapping`                    | 選択肢のキー → ストーリーに渡す値                                                                      |
| `if`                         | `{ arg \| global, truthy?, exists?, eq?, neq? }`: 条件に合うときだけ表示                               |
| `description`                | args の表に出す Markdown                                                                               |
| `name`                       | 表示名                                                                                                 |
| `type`                       | `'string'` または `{ name, required }`                                                                 |
| `action`                     | アクションパネルに、この名前で呼び出しを記録する                                                       |
| `table.category`             | 表とコントロールパネルでのグループの見出し                                                             |
| `table.type.summary`         | 表に出す型                                                                                             |
| `table.defaultValue.summary` | 表に出す既定値                                                                                         |
| `table.subcategory`          | カテゴリの中に置く、2 段目の見出し                                                                     |
| `table.readonly`             | コントロールは表示し、値は変えられないようにする                                                       |
| `table.disable`              | 行を隠す                                                                                               |

コントロールの種類は、`text`、`number`、`range`、`boolean`、`color`、`date`、`object`、`select`、
`multi-select`、`radio`、`inline-radio`、`check`、`inline-check`、`function`、`file` です。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large'],
      description: 'How much room the button takes',
      table: { category: 'Appearance', defaultValue: { summary: 'medium' } },
    },
    backgroundColor: { control: 'color', table: { category: 'Appearance' } },
    onClick: { action: 'clicked', table: { category: 'Events' } },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

コンポーネントの props は自動で argTypes になり（[Docgen](../writing-docs/autodocs.md#docgen)）、対応する props の無い arg のコントロールは
値から決まります（[コントロール](../essentials/controls.md#inferred-controls)）。`argTypes` には、自動で決まる内容で足りない分を書いてください。自分で書いた
`argTypes` が優先されます。

<!-- translated from: 4f733a62af96 -->
