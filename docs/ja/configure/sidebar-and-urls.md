# サイドバーと URL

## 幅 {#width}

サイドバーの右端をドラッグすると、幅を変えられます。左端まで寄せるとサイドバーは閉じます。閉じたサイドバーは、ツールバーの先頭にあるサイドバーのボタンを押すか、
ウィンドウの左端からドラッグすると、また開きます。ツールバーも隠しているときは、ツールバーの代わりに左端にボタンが出ます。サイドバーの右端はキーボードでも動かせます。Tab でフォーカスし、← と →（Shift を押すと大きく）で幅を変え、
Home で閉じ、End で最大にします。幅はブラウザーに保存されます。ユーザーがドラッグするまでは、
[機能と動作](./features-and-behavior.md)の `navSize` の幅です。

## ルート {#roots}

タイトルの最初の区切りまでがルートです。既定では節の見出しとして表示され、その下にコンポーネントが並びます。普通のフォルダと
して表示したり、最初から閉じておいたりするには、`.soroe/manager.ts` で設定します。

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  sidebar: {
    showRoots: false,
    collapsedRoots: ['guides'],
  },
});
```

## 並び順 {#order}

項目は、ファイルが見つかった順に並びます。`stories` のパターンの順、パターンの中ではパスの順、ファイルの中ではストーリーを
書いた順です（ドキュメントページが先頭）。`docs` だけで見つかったページは、そのすべての後に並びます。「ようこそ」のような
案内のページも、並び順を設定するまでは最後に出ます。並べ替えるには `soroe.config.ts` で `storySort` を設定します。Storybook の
`options.storySort` と同じ値を取り、並べ方も同じです。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  storySort: {
    // Introduction first, then Components (Button first inside it), then the rest
    order: ['Introduction', 'Components', ['Button', '*'], '*'],
    method: 'alphabetical',
  },
});
```

- `order` にはタイトルを並べます。子の順序は入れ子の配列で、書いていないタイトルはまとめて `'*'` で表します。`'*'` の直後の配列は、
  書いていないすべてのタイトルの子に適用されます。配列だけを渡すこともできます（`storySort: ['Introduction', '*']`）。
- `method` は `'configure'`（ファイルの順。既定）か `'alphabetical'` です。`'alphabetical'` は数字を数として比べ（`Item 2` は `Item 10` より
  前）、大文字と小文字を区別しません。
- `locales` は、名前の比較に使う言語です（`'ru-RU'` など）。
- `includeNames: true` にすると、タイトルの中のストーリーも名前で並べます。指定しなければ、ファイルの順のままです。
- タイトルは、その下に入れ子になったタイトルより前に来ます（`Forms` は `Forms/Input` より前）。
- サイドバーでは、グループに入らない最上位のタイトル（`Introduction`）が、見出しになるグループより前に来ます。Storybook と
  同じです。
- インデックスの 2 つの項目を比べる関数 `(a, b) => number` も渡せます。

`storySorts` には Storybook 11.1 と同じく、この並べ方を複数書けます。後ろの並べ方は、前の並べ方が同じ順位とした項目の順だけを決めます。
次の設定では、`Introduction` が先頭になり、ほかはアルファベット順に並びます。

```ts file=soroe.config.ts project=sorts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  storySorts: [{ order: ['Introduction'] }, { method: 'alphabetical' }],
});
```

両方を書いたときは、`storySort` を先に使います。`storySorts` には、それまでの並べ方を受け取って全体のリストを返す関数も書けます
（`(existing) => [{ order: ['Introduction'] }, ...existing]`）。

## 独自のラベル {#custom-labels}

`sidebar.renderLabel({ id, name, type })` は、項目に表示する文字列を返します。並べ替えのために付けた番号を取り除くといった
使い方ができます。

```ts file=.soroe/manager.ts project=labels
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => name.replace(/^\d+-/u, '') },
});
```

グローバルが変わるとラベルを描き直すので、ツールバーの言語に
合わせられます。

```ts nocheck
import { addons } from '@soroe/soroe/manager';

const JAPANESE = { Components: 'コンポーネント', Disabled: '使用不可' };
let locale = () => undefined;

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => (locale() === 'ja' ? JAPANESE[name] : undefined) },
});
addons.register('acme/labels', (api) => {
  locale = () => api.getGlobals().locale;
});
```

## URL {#urls}

| URL                                                                                     | 開くもの                                                                                                                     |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `?path=/story/<story id>`                                                               | ストーリー                                                                                                                   |
| `?path=/docs/<docs id>`                                                                 | ドキュメントページ                                                                                                           |
| `?path=/grid/`、`?path=/grid/<グループ>`                                                | [コンポーネントを並べたページ](../get-started/browse-stories.md#see-components-side-by-side)。グループを付けると、その中だけ |
| `?path=/settings/about`、`/settings/shortcuts`、`/settings/language`、`/settings/theme` | 設定メニューの各ページ                                                                                                       |
| `&args=key:value;…`                                                                     | 変更した args（[形式](../writing-stories/args.md#args-in-the-url)）                                                          |
| `&globals=key:value;…`                                                                  | 変更した globals                                                                                                             |
| `&tags=a;!b`                                                                            | サイドバーのタグの絞り込み                                                                                                   |
| `&statuses=new;!related`                                                                | サイドバーのステータスの絞り込み                                                                                             |
| `&compare=slider`                                                                       | [変更前後の比較](../sharing/compare.md)。`slider`、`side`、`diff` のどれか                                                   |

id は Storybook の規則に従うので（[コンポーネントの名前](../writing-stories/naming-components-and-hierarchy.md#ids-and-urls)）、
2 つのツールの間でリンクを移せます。その URL で開いたときだけレイアウトを変えるパラメーターは、
[埋め込み](../sharing/embed.md#embedding-the-catalog-with-a-reduced-ui)にあります。

## 項目を隠す {#hiding-entries}

`dev` タグの無いストーリーは一覧に出ません。`hideFromSidebar` を設定したタグのストーリーは常に隠れます
（[タグ](../writing-stories/tags.md)）。

<!-- translated from: 823d3d5dc374 -->
