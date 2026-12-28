# デザイン

design アドオンはストーリーの隣にデザインを表示する**デザイン**パネルを追加します。Figma のフレーム、画像、
iframe で開く任意のページ、ただのリンクを表示できます。

![ボタンのストーリーの下のデザインパネル。寸法の入ったボタンの仕様図と、ストーリーに重ねるチェックボックスがある](../../../images/ja/design.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/design'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { primary: true },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/abc123/Buttons?node-id=1-2',
    },
  },
};

export const WithSpecs: Story = {
  parameters: {
    design: [
      { type: 'image', name: 'Spec', url: '/button-spec.png' },
      { type: 'link', name: 'Guidelines', url: 'https://example.com/buttons' },
    ],
  },
};
```

| `type`    | 表示するもの                                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `figma`   | Figma によるファイルやフレームの埋め込み（トークン不要）                                                                           |
| `figspec` | フレームの画像。[カタログに保存したフレーム](#frames-saved-in-the-catalog)か、`accessToken` を使って Figma の API から描画したもの |
| `iframe`  | 任意の URL を iframe で表示（既定）                                                                                                |
| `image`   | 画像                                                                                                                               |
| `link`    | 新しいタブで開くリンク                                                                                                             |

配列を渡すと、上から順に並べて表示します。URL は絶対 URL（`https:`）か、`/` または `.` で始まるものに限ります。

## デザインをストーリーに重ねる {#laying-the-design-over-the-story}

_0.1.0-alpha.5 より後に追加（[新着情報](../../whats-new.md)）。_

`image` の画像か `figspec` のフレームの上にある**ストーリーに重ねる**をオンにすると、コンポーネントの上にデザインが重なります（保存した Figma のフレームの倍率は `1x` です）。

- **不透明度**: デザインの濃さを変えます。
- **差分**: コンポーネントとデザインで同じ所が黒くなります。色が残った所は一致していません。
- **書き出した倍率**: 画像の倍率です。2 倍の大きさで書き出した画像なら `2x` を選びます。選んだ倍率はブラウザーに保存されます。
- **X** と **Y**: デザインをピクセル単位で動かします。最初はコンポーネント（ストーリーの最初の要素）の左上に合わせて
  表示します。デコレーターがコンポーネントのまわりに余白を付けているときは、その分だけ動かしてください。

ストーリーの幅は、[ビューポート](../../essentials/viewport.md)かデコレーターでフレームと同じにしてください。デザインを
引き伸ばして幅を合わせることはしません。文字の描き方はブラウザーとデザインツールで少し違うので、差分には文字の縁が
いつも残ります。

Figma の埋め込みやほかのページには、それぞれの拡大率とスクロール位置があるので、ストーリーには重ねられません。`figspec` を
使うか、フレームを画像として書き出すか、[フレームをカタログに保存](#frames-saved-in-the-catalog)してください。保存すると、
`figma` のデザインにも**ストーリーに重ねる**が付きます。

## カタログに保存したフレーム {#frames-saved-in-the-catalog}

_0.0.5 より後に追加（[新着情報](../../whats-new.md)）。_

`soroe figma pull` は、ストーリーに書かれた Figma のフレームを SVG ファイルとして保存します。保存すると、カタログは
トークンなしでフレームを表示します。

```sh
FIGMA_ACCESS_TOKEN=figd_... bunx soroe figma pull
```

- このコマンドは、ストーリーのファイルとプレビューのファイルから、`node-id` の付いた figma.com のアドレス（Figma の
  **選択範囲へのリンクをコピー**で得られるもの）を探します。Figma には Figma のファイルごとに 1 回問い合わせ、カタログの
  ルートで配信される静的フォルダに `soroe-figma/` フォルダを書き出します。静的フォルダは、
  [`staticDirs`](../../configure/images-and-assets.md) の指定がなければ `public/` です。`-o <dir>` で別のフォルダを指定できます。
- `accessToken` のない `figspec` のデザインは、保存したフレームと保存した日を表示します。`figma` のデザインは Figma の
  埋め込みのままで、保存したフレームを重ねる**ストーリーに重ねる**が付きます。
- 開発サーバー、ビルド、公開したカタログは、保存したファイルをそのまま配信します。フォルダをコミットするか、ビルドの前に
  このコマンドを実行してください。
- 保存したフレームは写しです。デザインが変わったら、もう一度コマンドを実行してください。どのストーリーにも書かれなくなった
  フレームは削除されます。今回 Figma から取得できなかったフレームは前回の写しが残り、コマンドは 1 で終了します。

トークンは、スコープ `file_content:read` を持つ Figma のパーソナルアクセストークンです。トークンを読むのはこのコマンド
だけで、送り先は `api.figma.com` だけです。保存するファイルにトークンは入りません。Figma はトークンごとに問い合わせの
頻度を制限しているので、CI のたびに実行せず、デザインが変わったときに実行してください。

**制限**: アドレスはストーリーのファイルにそのまま書いてある必要があります。ストーリーの実行中に組み立てたアドレスは
見つかりません。SVG の文字は、Figma が書き出すとおりアウトラインとして保存されます。

## トークン {#tokens}

**`figspec` のトークン（`accessToken`）はビルドしたカタログの JavaScript に含まれます。** ほかの人が開けるカタログでは、
[フレームを保存する](#frames-saved-in-the-catalog)か、`figma` タイプを使ってください。

<!-- translated from: 58cb32c2ca0c -->
