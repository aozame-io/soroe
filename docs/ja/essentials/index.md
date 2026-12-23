# 基本機能

次の機能は組み込み済みで、既定で有効です。`soroe.config.ts` の `features`（キーは Storybook の `features` と同じ）で、
1 つずつ無効にできます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  features: { measure: false, outline: false },
});
```

| 機能                                              | `features` のキー    | 場所                                                                                        |
| ------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------- |
| [アクション](./actions.md)                        | `actions`            | アクションパネル                                                                            |
| [Backgrounds](./backgrounds.md)                   | `backgrounds`        | ツールバー                                                                                  |
| [カラーピッカー](./color-picker.md)               | `colorPicker`        | ツールバー                                                                                  |
| [コントロール](./controls.md)                     | `controls`           | コントロールパネル                                                                          |
| [Highlight](./highlight.md)                       | `highlight`          | アドオンと a11y のための API                                                                |
| インタラクション                                  | `interactions`       | インタラクションパネル（[インタラクションテスト](../writing-tests/interaction-testing.md)） |
| [Measure と Outline](./measure-and-outline.md)    | `measure`、`outline` | ツールバー                                                                                  |
| [ツールバーと globals](./toolbars-and-globals.md) | `toolbars`           | ツールバー                                                                                  |
| [ビューポート](./viewport.md)                     | `viewport`           | ツールバー                                                                                  |

[Themes](./themes.md) は、Storybook では essentials の一部でありながら別のパッケージになっています。Soroe では、ほかの
[同梱のアドオン](../addons/index.md#bundled-addons)と同じく、`addons` に書いて使います。

<!-- translated from: 511ee3076880 -->
