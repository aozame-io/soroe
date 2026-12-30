# Angular

Angular のコンポーネントは、Bun のバンドラープラグインがソースを整えたあと、ブラウザーの中で Angular 自身の JIT コンパイラーが
コンパイルします。プラグインをプロジェクトのルートの `bunfig.toml` に追加してください。開発サーバーも `soroe build` も
このファイルから読みます。

```toml
[serve.static]
plugins = ["@soroe/soroe/plugins/angular"]
```

```ts nocheck
// soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'angular', stories: ['src/**/*.stories.ts'] });
```

Soroe はプロジェクトに入っている Angular のパッケージ（`@angular/core`、`@angular/common`、`@angular/compiler`、
`@angular/platform-browser`）を使います。バージョン 20 以降が必要で、動作は Angular 20、21、22 で確かめています。Angular CLI と
そのビルダーは使わないので、ほかに入れるものはありません。

スタンドアロンのコンポーネントも、NgModule で宣言したコンポーネントも動きます。シグナルの API（`input()`、`model()`、
`output()`、`viewChild()` など）、`templateUrl`、`styleUrl`、`styleUrls`、コンストラクターや `inject()` で注入するサービス、
パイプ、ディレクティブにも対応しています。`styleUrl` と `styleUrls` では[コンパイラーを入れれば](../../configure/styling-and-css.md)
Sass、Less、Stylus も使えます。

```ts nocheck
// src/rating.component.ts
import { Component, input, model, output } from '@angular/core';

@Component({
  selector: 'app-rating',
  templateUrl: './rating.component.html',
  styleUrl: './rating.component.css',
})
export class RatingComponent {
  /** The text before the stars. */
  label = input('Rating');
  /** The picked rating. Two-way: `[(value)]`. */
  value = model(3);
  /** Emits the new rating when a star is picked. */
  rate = output<number>();

  pick(star: number) {
    this.value.set(star);
    this.rate.emit(star);
  }
}
```

```html
<!-- src/rating.component.html -->
<span>{{ label() }}</span>
@for (star of [1, 2, 3, 4, 5]; track star) {
<button type="button" [attr.aria-pressed]="star <= value()" (click)="pick(star)">
  {{ star }} ★
</button>
}
```

```css
/* src/rating.component.css */
button[aria-pressed='false'] {
  opacity: 0.5;
}
```

## ストーリー {#stories}

ストーリーは `@storybook/angular` と同じ書き方です。`render` が無いときは、args のうちコンポーネントの入力と出力に当たるものを
バインドして描画します。下の例では `<app-rating [label]="label" [value]="value" (rate)="rate($event)">` になります。
どちらでもない args はコンポーネントのインスタンスに設定します。

```ts nocheck
// src/rating.stories.ts
import { argsToTemplate, type Meta, type StoryObj } from '@soroe/soroe/angular';
import { fn } from '@soroe/soroe/test';

import { RatingComponent } from './rating.component';

const meta: Meta<RatingComponent> = {
  title: 'Components/Rating',
  component: RatingComponent,
  tags: ['autodocs'],
  args: { label: 'Rating', value: 3, rate: fn() },
};
export default meta;

type Story = StoryObj<RatingComponent>;

export const Default: Story = {};

export const WithTemplate: Story = {
  render: (args) => ({
    props: args,
    template: `<p>How was it?</p><app-rating ${argsToTemplate(args)}></app-rating>`,
  }),
};
```

`render` 関数は次のキーを持つオブジェクトを返します。

| キー                | 内容                                                                           |
| ------------------- | ------------------------------------------------------------------------------ |
| `props`             | テンプレートが読む値と、イベントのバインドが呼ぶ関数                           |
| `template`          | ストーリー自身のテンプレート。省くと、コンポーネントからテンプレートを作ります |
| `moduleMetadata`    | ストーリーのための `declarations`、`imports`、`providers`、`schemas`           |
| `applicationConfig` | `bootstrapApplication` に渡すもの。ストーリー全体の `providers` など           |
| `styles`            | ストーリーのテンプレートに当てる CSS                                           |

`argsToTemplate(args)` は、自分で書くテンプレートのためのバインドを作ります。`undefined` の args は出さないので、入力は既定値の
ままになります。`{ include: [...] }` と `{ exclude: [...] }` で args を選べます。

コントロールを変えると、新しい args は動いているコンポーネントに届きます。そのため、コンポーネントが内部に持つ状態は残ります。
テンプレート、モジュールのメタデータ、アプリケーションの設定のどれかが変わると、ストーリーは最初から描画し直します。

## デコレーター {#decorators}

`@soroe/soroe/angular` は、`@storybook/angular` の 3 つのデコレーターを export しています。

```ts nocheck
// src/user-card.stories.ts
import { provideRouter } from '@angular/router';
import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
} from '@soroe/soroe/angular';

import { UserCardComponent } from './user-card.component';
import { UserCardModule } from './user-card.module';

const meta: Meta<UserCardComponent> = {
  component: UserCardComponent,
  decorators: [
    // What the story's component needs around it
    moduleMetadata({ imports: [UserCardModule] }),
    // Providers for the application: the router, HTTP, a store
    applicationConfig({ providers: [provideRouter([])] }),
    // Wraps the story's template: a function of the template, or a component
    componentWrapperDecorator((story) => `<div style="max-width: 360px">${story}</div>`),
  ],
};
export default meta;
```

`BrowserModule` を連れてくるモジュール（`BrowserAnimationsModule` など）は、アプリケーションだけが import できます。
`moduleMetadata` にそうしたモジュールを書くと、Soroe はその providers をアプリケーションに渡し、`applicationConfig` を使うように
警告を出します。

## ワークスペースの設定 {#workspace-settings}

プロジェクトに `angular.json` があるときは、ビルドの設定のうち次のものを使います。

| 設定                                    | カタログでの扱い                                                     |
| --------------------------------------- | -------------------------------------------------------------------- |
| `styles`                                | preview ファイルより先に、キャンバスに読み込みます                   |
| `zone.js` を含む `polyfills`            | zone.js を読み込み、変更検知に使います                               |
| `polyfills`（ファイル）                 | `styles` より先に、キャンバスに読み込みます                          |
| `assets`（フォルダ）                    | [静的ファイル](../../configure/images-and-assets.md)として配信します |
| `stylePreprocessorOptions.includePaths` | Sass が `@use` と `@import` をここから探します                       |

設定は、`@storybook/angular:start-storybook` のような `@storybook/angular` のターゲットがあるプロジェクトから読みます。
ターゲットの設定に、`browserTarget` が指すビルドの設定を合わせて使います。同じ項目が両方にあるときは、ターゲットの設定を
使います。このターゲットが無いワークスペースでは、最初のアプリケーションから読みます。ほかのプロジェクトを読むときは
`framework: { name: '@storybook/angular', options: { project: 'docs' } }` のように名前を書きます。

ページに zone.js が無いとき、ストーリーはゾーンレスの変更検知で動きます。`@storybook/angular` のターゲットがあるプロジェクトでは、
Storybook と同じように、`polyfills` に無くても Angular 20 なら zone.js を読み込みます。読み込むかどうかは
`experimentalZoneless` で変えられます。

zone.js はブラウザーの `await` を追えません。このため zone.js を使うときは、Angular CLI と同じように、プロジェクトの `async` 関数を書き換えます。
書き換えにはプロジェクトに入っている TypeScript を使います。パッケージの `async` 関数は書き換えません。

## 引数の表 {#args-table}

[引数の表](../../writing-docs/autodocs.md#docgen)とコントロールはコンポーネントのソースから作ります。入力、出力、プロパティ、
メソッド、クエリを Storybook と同じ区分に分け、型、既定値、JSDoc のコメントを付けます。Compodoc は要りません。リテラルの
ユニオンと `enum` はラジオボタンかセレクトのコントロールになります。

すでに Compodoc を動かしているプロジェクトでは、Storybook と同じように、その出力を preview ファイルで渡せます。渡すと、
表の行は Compodoc の出力から作ります。

```ts nocheck
// .soroe/preview.ts
import { setCompodocJson } from '@soroe/soroe/angular';

import docJson from '../documentation.json';

setCompodocJson(docJson);
```

## `@storybook/angular` から移るとき {#coming-from-storybookangular}

`bunfig.toml` に [Storybook 互換プラグイン](../../migration.md)を入れると、`@storybook/angular` と `@storybook/angular-vite` からの
import は `@soroe/soroe/angular` を指します。設定の `framework: '@storybook/angular'` は Angular のレンダラーを選びます。
ストーリーのファイルを変える必要はありません。

```toml
[serve.static]
plugins = ["@soroe/soroe/plugins/angular", "@soroe/soroe/storybook-compat"]
```

## コンポーネントを保存したとき {#saving-a-component}

コンポーネント、テンプレート、スタイルのどれかを保存すると、キャンバス全体を再読み込みします。Angular はコンパイルしたクラスを
持ち続けるので、その場で入れ替えられないためです。

## まだ対応していないもの {#not-supported-yet}

- 事前コンパイル（AOT）。ストーリーは JIT コンパイラーで動くので、ビルドしたカタログには `@angular/compiler` が入ります。
  テンプレートの検査も、カタログをビルドしたときではなく、ストーリーを開いたときに行われます。
- コンポーネントのインラインの `styles` に書いた Sass や Less（`inlineStyleLanguage`）。`styleUrl` を使ってください。
- `glob` を使った `assets` の項目。配信するのはフォルダ全体だけです。
- `tsconfig.json` の `extends` に拡張子なしで書いたファイル（`"extends": "../../tsconfig.base"`）。Bun はそのファイルの `paths` と
  `experimentalDecorators` を読みません。`../../tsconfig.base.json` と書いてください。
- PostCSS の設定が無い Tailwind。Angular CLI は `tailwind.config.js` を自動で見つけますが、Soroe では Tailwind のプラグインを書いた
  [PostCSS の設定](../../configure/styling-and-css.md#postcss)が必要です。
- Nx のワークスペース（`project.json`）。スタイルは [preview ファイル](../../configure/index.md)に書いてください。
- Compodoc の自動実行（Storybook のビルダーの `compodoc: true`）。Soroe 自身の docgen か、`setCompodocJson` に渡した JSON を使います。
- Compodoc の JSON にあるコンポーネントの説明。クラスの JSDoc コメントを使います。
- Angular での [portable stories](../../api/portable-stories.md) と [Vitest プラグイン](../../writing-tests/integrations/vitest.md)。

次の点は意図して Storybook と変えています。

- 引数の表で必須の印が付くのは、本当に必須の入力（`input.required()`、`@Input({ required: true })`）だけです。Compodoc を使う
  Storybook は、省略可能でないメンバーすべてに印を付けます。
- private と protected のメンバー、ライフサイクルのフック（`ngOnInit` など）は、引数の表に出しません。

<!-- translated from: dd6485ae408f -->
