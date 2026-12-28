# RTL

RTL アドオンはストーリーの表示を左から右と右から左で切り替えるボタンをツールバーに追加します。コミュニティのアドオン
`storybook-addon-rtl` と同じ働きをし、使う globals も同じです。`addons` に `storybook-addon-rtl` と書いても、このアドオンが読み込まれます。

![アラビア語で、右から左に並べて表示したプロジェクトのページ](../../../images/ja/rtl.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/rtl'] });
```

ボタンは globals の `addonRtl`（`'ltr'` か `'rtl'`）を設定します。この値が、ストーリーを描画する要素の `dir` 属性になります。最初から
右から左にするには、`initialGlobals` を使います。

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = { initialGlobals: { addonRtl: 'rtl' } };

export default preview;
```

ストーリーで向きを固定することもできます。そのストーリーではボタンが無効になります。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'שמירה' } } satisfies Meta<typeof Button>;
export default meta;

export const RightToLeft: StoryObj<typeof meta> = { globals: { addonRtl: 'rtl' } };
```

CSF Next では、`@soroe/soroe/addons/rtl` から `addonRtl` をインポートして、`definePreview` に `addons: [addonRtl()]` と
書きます。

言語に合わせてコンポーネントも変わる場合は、代わりに [i18n アドオン](./i18n.md)を使ってください。ロケールメニューが `<html>` の
`lang` と `dir` を設定します。

<!-- translated from: 87ba36b22560 -->
