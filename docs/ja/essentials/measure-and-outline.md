# Measure と Outline

余白とレイアウトを確かめるための、2 つのツールバーのツールです。

- **Measure**（ショートカット `M`）: キャンバスの要素にポインターを重ねると、大きさが出て、margin・border・padding が色で
  示されます。globals の `measureEnabled` です。
- **Outline**: すべての要素を枠で囲み、入れ子と揃いを見やすくします。globals の `outline` です。

フォント、色、コントラスト、CSS 変数も見るには、[DevTools アドオン](../addons/bundled/devtools.md)を追加してください。

どちらも globals を使って、ストーリーで固定したり、起動時から有効にしたりできます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Outlined: StoryObj<typeof meta> = { globals: { outline: true } };
```

無効にするには `features: { measure: false, outline: false }` を使います。

<!-- translated from: 8e4854642613 -->
