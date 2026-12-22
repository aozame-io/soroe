# Baseline の確認

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）。_

[Baseline](https://web.dev/baseline) は、Web の機能がどのくらい多くのブラウザーで使えるかを示す目安です。Baseline アドオンは、
表示中のストーリーの HTML と CSS、その裏側の JavaScript を調べ、使う人のブラウザーで動かないかもしれない機能を並べます。

| 状態         | 意味                                             |
| ------------ | ------------------------------------------------ |
| 限定的       | 主要なブラウザーのうち、対応していないものがある |
| 新しく使える | すべてが対応しているが、まだ 30 か月たっていない |
| 広く使える   | すべてが対応してから 30 か月以上たっている       |

![Baseline パネル。text-wrap: pretty を「限定的」、@supports の中の corner-shape を「対策済み」として並べている](../../images/baseline.png)

```sh
bun add -d @soroe/addon-baseline
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-baseline'],
});
```

## Baseline パネル {#the-baseline-panel}

パネルを開いたときに、そのストーリーを調べます。閉じている間は何も読み込みません。一覧は最大で 3 つです。

- **基準に届かない HTML と CSS**: 直すかどうかを考えるものです。**キャンバスに表示**を押すと、その機能を使っている要素を枠で
  囲みます。id は [webstatus.dev](https://webstatus.dev/) のページへのリンクです。
- **基準に届かないが、対策済み**: `@supports` の中で使っているか、同じプロパティの古い値を先に書いてあるものです。
- **このストーリーが読み込むファイルの JavaScript**: 参考用です。

CSS のルールは、ストーリーの要素がセレクターに当てはまれば数えます。要素がどの状態かは問いません。`.button:hover` は、
ポインターが重なっていないボタンでも数えます。

## 基準を選ぶ {#choosing-the-target}

`parameters.baseline` は、プロジェクト、コンポーネント、ストーリーのどこにでも書けます。

| キー      | 意味                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------- |
| `target`  | `'widely'`（既定）、`'newly'`、または年。`2024` なら、2024 年の終わりまでに Baseline に入ったものを認める |
| `test`    | `'todo'`（既定）はパネルに出すだけ、`'error'` は `soroe test` でも失敗させる、`'off'` は何も調べない      |
| `ignore`  | 基準に届かなくても認める機能の id。パネルに出ているものを書く                                             |
| `disable` | `true` で、`test: 'off'` と同じく確認をやめる                                                             |

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    baseline: { target: 2024, test: 'error', ignore: ['accent-color'] },
  },
};

export default preview;
```

対応していないブラウザーで使っても困らない機能は、たくさんあります。たとえば `text-wrap: pretty` が効かなくても、
折り返しが少し不格好になるだけです。`test: 'error'` にする前にパネルで何が見つかるかを見て、認める機能を `ignore` に
書いてください。

Vitest と bun test では、この確認は動きません。データを読み込む元の、ビルドしたカタログが無いためです。

## 見つけられないもの {#what-it-cant-see}

- **JavaScript** は、ストーリーファイルが直接または間接に読み込むソースファイルから読み取ります。パッケージの中は調べません。
  ソースから型が分からない値のメソッドも調べません。`new CloseWatcher()` と `document.startViewTransition()` は見つかりますが、
  `element.showPopover()` は見つかりません。ファイルの中で対応を確かめている機能
  （`if ('startViewTransition' in document)`）は並べません。こうした限界があるので、JavaScript でテストが失敗することは
  ありません。
- `??=` のような**構文**は報告しません。どう変換されるかは、アプリのビルドの設定で決まります。
- **`insertRule` で足した CSS** も見つけられません。一部の CSS-in-JS ライブラリが本番ビルドで使う方法で、ブラウザーが知らない
  宣言は、その時点で捨てられています。
- **ベンダープレフィックス付きのプロパティ**、カスタムプロパティ、`cursor` の値は、わざと飛ばしています。

JavaScript と、ストーリーの無いコードは、リンターのほうがよく見つけます。
[`@eslint/css`](https://github.com/eslint/css) と
[`stylelint-plugin-use-baseline`](https://github.com/ryo-manba/stylelint-plugin-use-baseline) にも Baseline のルールがあります。

**Storybook との違い**: Storybook 自身には、この確認はありません。

<!-- translated from: 43f706967c04 -->
