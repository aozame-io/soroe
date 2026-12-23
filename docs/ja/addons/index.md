# アドオン

アドオンはカタログを拡張します。UI にはストーリーの隣のパネル、ツールバーのツール、キーボードショートカット、
ページ全体を足せます。キャンバスにはデコレーター・parameters・globals を足せます。組み込みの機能（コントロール、
アクション、インタラクション、ツールバーのツール）も、同じ API で書かれています。

## アドオンを入れる {#installing-addons}

`soroe.config.ts` に、パッケージ名かパスでアドオンを並べます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [
    // Bundled with soroe
    '@soroe/soroe/addons/themes',
    // A local folder with manager.ts and/or preview.ts
    './addons/notes',
    // With options, passed to the addon's preset
    { name: './addons/flags', options: { strict: true } },
  ],
});
```

```ts file=addons/notes/manager.ts
import { addons, h, types, useParameter } from '@soroe/soroe/manager';

function NotesPanel(): HTMLElement {
  const notes = useParameter('notes', 'No notes for this story.');
  return h('div', { style: 'padding: 12px' }, String(notes));
}

addons.register('acme/notes', () => {
  addons.add('acme/notes/panel', { type: types.PANEL, title: 'Notes', render: () => NotesPanel() });
});
```

```ts file=addons/flags/preset.ts
export const previewAnnotations = (entries: string[] = [], options: { strict?: boolean } = {}) => [
  ...entries,
  options.strict === true ? './strict.ts' : './preview.ts',
];
```

```ts file=addons/flags/preview.ts
export const parameters = { flags: { strict: false } };
```

```ts file=addons/flags/strict.ts
export const parameters = { flags: { strict: true } };
```

それぞれの項目は、Storybook の `main.ts` の `addons` と同じ手順で解決されます。

1. `<name>/preset` があれば、それを[プリセット](./writing-presets.md)として使います。プリセットの `managerEntries` と
   `previewAnnotations` が、読み込むファイルを決めます。
2. 無ければ、`<name>/manager` と `<name>/preview` のうち、あるものを読み込みます（パッケージの `exports`、
   またはフォルダの `manager.ts` / `preview.ts`）。
3. どれも無ければ、`Could not resolve addon …` を出してビルドを止めます。

読み込む順序は、組み込みの機能が先で、その後にアドオンが `addons` に書いた順で続きます。キャンバスではデコレーターがこの順に重なり、プレビュー
ファイルのものが一番外側です。設定を変えると開発サーバーがビルドし直します。アドオンのマネージャー側のコードを
変えたときは、ページを再読み込みしてください。

## 同梱のアドオン {#bundled-addons}

次のアドオンは Soroe に含まれていて、対応する Storybook のアドオンと同じく、`addons` に書いたときだけ追加されます。

| 項目                                | 追加されるもの                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@soroe/soroe/addons/themes`        | コンポーネントのテーマ切り替え（[Themes](../essentials/themes.md)）                                                                               |
| `@soroe/soroe/addons/i18n`          | ロケールメニュー（[ロケール](./bundled/i18n.md)）                                                                                                 |
| `@soroe/soroe/addons/pseudo-states` | `:hover`、`:focus` などの状態でストーリーを表示する（[疑似状態](./bundled/pseudo-states.md)）                                                     |
| `@soroe/soroe/addons/devtools`      | ポインターを重ねた要素のスタイル、ダークモードなどのメディア特性、コンソールパネル（[DevTools](./bundled/devtools.md)）                           |
| `@soroe/soroe/addons/draw`          | 画面を共有するレビューで、ストーリーやドキュメントページを指したり、線、図形、文字を書き込んだりする道具（[書き込み](./bundled/draw.md)）         |
| `@soroe/soroe/addons/pin-notes`     | ストーリーの要素に付けるメモ。Markdown でコピーできる（[ピン留めメモ](./bundled/pin-notes.md)）                                                   |
| `@soroe/soroe/addons/export`        | ストーリーやドキュメントページを PNG、WebP、SVG、PDF に、ビルドしたカタログを ZIP に保存する（[書き出し](./bundled/export.md)）                   |
| `@soroe/soroe/addons/links`         | ストーリー間のリンク（[リンク](./bundled/links.md)）                                                                                              |
| `@soroe/soroe/addons/design`        | Figma のフレームや画像を出すデザインパネル（[デザイン](./bundled/design.md)）                                                                     |
| `@soroe/soroe/addons/tag-badges`    | サイドバーとツールバーに出すタグのバッジ（[タグバッジ](./bundled/tag-badges.md)）                                                                 |
| `@soroe/soroe/addons/dark-mode`     | カタログ UI のライト／ダーク切り替え（[ダークモード](./bundled/dark-mode.md)）                                                                    |
| `@soroe/soroe/addons/react-router`  | React のストーリーで使う React Router と、記録のパネル（[React Router](./bundled/react-router.md)）                                               |
| `@soroe/soroe/addons/msw`           | ストーリーで使う Mock Service Worker（[ネットワークリクエストのモック](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)） |
| `@soroe/soroe/addons/rtl`           | ストーリーを右から左の表示に切り替えるボタン（[RTL](./bundled/rtl.md)）                                                                           |
| `@soroe/soroe/addons/react-i18next` | React のストーリーで使う react-i18next。ロケールメニューで切り替える（[react-i18next](./bundled/react-i18next.md)）                               |

### 別のパッケージのアドオン {#addons-in-their-own-packages}

次のアドオンは別のパッケージです。`@soroe/soroe` と同じバージョンを入れて、`addons` に書きます。

| パッケージ          | 追加されるもの                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@soroe/addon-a11y` | アクセシビリティパネル、見え方のシミュレーター、テストでのアクセシビリティの検査（[アクセシビリティテスト](../writing-tests/accessibility-testing.md)） |
| `@soroe/addon-mdx`  | MDX で書くドキュメントページ（[MDX](../writing-docs/mdx.md)）                                                                                           |

### Storybook のアドオン名 {#storybook-addon-names}

Storybook の `main.ts` の `addons` はそのまま写せます。Soroe 自身が機能を持っているアドオンの名前なら、パッケージを
入れる必要はありません。ただし、Soroe でも別のパッケージになっている 2 つは入れてください。

| 書いた名前                                                                                                                                                                                                                                                                                                                             | 読み込まれるもの                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `@storybook/addon-themes`、`@storybook/addon-links`、`@storybook/addon-designs`、`storybook-addon-pseudo-states`、`storybook-addon-tag-badges`、`storybook-dark-mode`、`@vueless/storybook-dark-mode`、`storybook-addon-remix-react-router`、`storybook-i18n`、`storybook-react-i18next`、`storybook-addon-rtl`、`msw-storybook-addon` | 上の同梱アドオン                                                                                           |
| `@storybook/addon-a11y`                                                                                                                                                                                                                                                                                                                | `@soroe/addon-a11y`（入っているとき）。無ければ何も読み込まず、警告を出す                                  |
| `@storybook/addon-docs`                                                                                                                                                                                                                                                                                                                | `@soroe/addon-mdx`（入っているとき。オプションもそのまま渡る）。自動生成のドキュメントページは組み込み済み |
| `@storybook/addon-vitest`、`@storybook/addon-coverage`、`@storybook/addon-mcp` と、かつての essentials（`@storybook/addon-essentials`、`-actions`、`-backgrounds`、`-controls`、`-highlight`、`-interactions`、`-measure`、`-outline`、`-toolbars`、`-viewport`）                                                                      | 無し（組み込み済み）                                                                                       |
| `@storybook/addon-onboarding`、`@chromatic-com/storybook`、`@storybook/addon-webpack5-compiler-swc`、`-babel`、`@storybook/addon-styling-webpack`                                                                                                                                                                                      | 無し。対応するものが無いので警告を出す                                                                     |

`managerMode: 'react'` のときは、1 行目の名前のパッケージが入っていれば、同梱アドオンの代わりにそのパッケージを読み込みます
（`msw-storybook-addon` は、どちらのモードでもパッケージがあればそちらを読み込みます）。インポートには引き続き Soroe のモジュール名を使います
（`@storybook/addon-themes` ではなく `@soroe/soroe/addons/themes`）。[Storybook から移行する](../migration.md#3-rewrite-imports)を
見てください。

## Storybook のアドオン {#storybook-addons}

Storybook の React 製 UI 向けに書かれたアドオンのパッケージは、互換モードで動かせます。
[Storybook のアドオン](./storybook-addons.md)を見てください。

## アドオンを書く {#writing-addons}

- [アドオンを書く](./writing-addons.md): 手順を追ったガイド
- [アドオンの種類](./addon-types.md): パネル・ツール・ページ
- [アドオン API](./addons-api.md): フック、マネージャー API、プレビュー API
- [プリセットを書く](./writing-presets.md)

<!-- translated from: 356d19165d3a -->
