# ESLint プラグイン

`@soroe/eslint-plugin` は、カタログが動かなくなるような、ストーリーファイルの間違いを見つけます。たとえば、デフォルトエクスポートが無い、
`play` 関数で `await` を忘れている、インデクサーが読めない `title` になっている、といった間違いです。ルールと設定は Storybook の
`eslint-plugin-storybook` と同じで、接頭辞だけが `storybook/` ではなく `@soroe/` です。[ESLint](https://eslint.org/)、
[oxlint](https://oxc.rs/docs/guide/usage/linter)、`bun lint` で動きます。依存パッケージはありません。

```sh
bun add -d @soroe/eslint-plugin
```

## ESLint {#eslint}

`eslint.config.js` に設定を追加します。どの設定も `*.stories.*` と `*.story.*` のファイルに適用されます。
`soroe.config.*` にも適用されますが、これは `no-uninstalled-addons` ルールのためだけです。

```js nocheck
import soroe from '@soroe/eslint-plugin';

export default [
  // your other configs
  ...soroe.configs['flat/recommended'],
];
```

ルールを変えるには、その後にストーリーファイル向けのブロックを足します。

```js nocheck
export default [
  ...soroe.configs['flat/recommended'],
  {
    files: ['**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)'],
    rules: {
      '@soroe/hierarchy-separator': 'error',
      '@soroe/default-exports': 'off',
    },
  },
];
```

| 設定                                                     | ルール                                                      |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| `flat/recommended`                                       | 下の表で ✅ の付いたものすべて                              |
| `flat/csf`                                               | CSF のルール                                                |
| `flat/csf-strict`                                        | `flat/csf` と、`no-stories-of`、`no-title-property-in-meta` |
| `flat/addon-interactions`                                | play 関数のルール                                           |
| `recommended`、`csf`、`csf-strict`、`addon-interactions` | 同じもの。`.eslintrc` 用（ESLint 9）                        |

Storybook の設定と同じく、ストーリーファイルでは `react-hooks/rules-of-hooks` と `import-x/no-anonymous-default-export` も
無効にします。`render` 関数はコンポーネントではないためです。

## oxlint と bun lint {#oxlint-and-bun-lint}

どちらも `.oxlintrc.json` の `jsPlugins` でプラグインを読み込みます。`files` のパターンには ESLint の `@(…)` ではなく
波括弧を使います。

```jsonc
{
  "jsPlugins": ["@soroe/eslint-plugin"],
  "overrides": [
    {
      "files": ["**/*.stories.{ts,tsx,js,jsx,mjs,cjs}", "**/*.story.{ts,tsx,js,jsx,mjs,cjs}"],
      "rules": {
        "@soroe/await-interactions": "error",
        "@soroe/context-in-play-function": "error",
        "@soroe/default-exports": "error",
        "@soroe/hierarchy-separator": "warn",
        "@soroe/no-redundant-story-name": "warn",
        "@soroe/no-renderer-packages": "error",
        "@soroe/prefer-pascal-case": "warn",
        "@soroe/static-csf-properties": "error",
        "@soroe/story-exports": "error",
        "@soroe/use-storybook-expect": "error",
        "@soroe/use-storybook-testing-library": "error",
      },
    },
    {
      "files": ["soroe.config.{js,cjs,mjs,ts}"],
      "rules": { "@soroe/no-uninstalled-addons": "error" },
    },
  ],
}
```

この設定は、`flat/recommended` の内容をそのまま書いたものです。`oxlint` か `bun lint` をいつもどおり実行してください。

## ルール {#rules}

✅ = `recommended` に含まれる。🔧 = `--fix` で直せる。💡 = エディターが修正を提案する。

| ルール                                                            | 報告する内容                                                          | ✅  | 🔧 💡 |
| ----------------------------------------------------------------- | --------------------------------------------------------------------- | --- | ----- |
| [`await-interactions`](#await-interactions)                       | `await` の無い `userEvent`、`expect`、`waitFor`、`findBy*` の呼び出し | ✅  | 🔧 💡 |
| [`context-in-play-function`](#context-in-play-function)           | コンテキストを渡さない `Other.play()` の呼び出し                      | ✅  |       |
| [`csf-component`](#csf-component)                                 | `component` の無い meta                                               |     |       |
| [`default-exports`](#default-exports)                             | デフォルトエクスポート（meta）の無いストーリーファイル                | ✅  | 🔧 💡 |
| [`hierarchy-separator`](#hierarchy-separator)                     | `title` で `/` の代わりに使われた `\|`                                | ✅  | 🔧 💡 |
| [`meta-satisfies-type`](#meta-satisfies-type)                     | `satisfies Meta` ではなく `as Meta` や `const meta: Meta`             |     | 🔧    |
| [`no-redundant-story-name`](#no-redundant-story-name)             | エクスポート名から作られる名前と同じ `name`                           | ✅  | 💡    |
| [`no-renderer-packages`](#no-renderer-packages)                   | `@storybook/react` などのレンダラーのパッケージからのインポート       | ✅  |       |
| [`no-stories-of`](#no-stories-of)                                 | `storiesOf`                                                           |     |       |
| [`no-title-property-in-meta`](#no-title-property-in-meta)         | meta の `title`（自動タイトルだけを使う場合）                         |     | 💡    |
| [`no-uninstalled-addons`](#no-uninstalled-addons)                 | `soroe.config.*` にあって `package.json` に無いアドオン               | ✅  |       |
| [`prefer-pascal-case`](#prefer-pascal-case)                       | PascalCase ではないストーリーのエクスポート                           | ✅  | 💡    |
| [`static-csf-properties`](#static-csf-properties)                 | インデクサーが読めない `title`、`id`、`tags`、`includeStories`        | ✅  | 💡    |
| [`story-exports`](#story-exports)                                 | ストーリーの無いストーリーファイル                                    | ✅  |       |
| [`use-storybook-expect`](#use-storybook-expect)                   | `@soroe/soroe/test` 以外からインポートした `expect`                   | ✅  |       |
| [`use-storybook-testing-library`](#use-storybook-testing-library) | `@testing-library/*` からのインポート                                 | ✅  | 🔧 💡 |

`@soroe/soroe/test`、`storybook/test`、`@storybook/test` はどれもテストライブラリとして扱うので、Storybook 向けに書いた
ストーリーはそのままで構いません。

### await-interactions {#await-interactions}

`userEvent.*`、`expect(…).toX()`、`waitFor`、`waitForElementToBeRemoved`、`canvas.findBy*`、`Other.play()` は Promise を
返します。`await` が無いと、呼び出しが終わる前に play 関数が終わり、アサーションが失敗しても分からなくなります。自動修正は `await` を
足し、関数を `async` にします。Promise を return している呼び出しと、テストライブラリのものではない `userEvent` は対象外です。

### context-in-play-function {#context-in-play-function}

`await Primary.play(context)` か `await Primary.play({ ...context, extra })` と書きます。別のストーリーの play 関数には、
このストーリーのキャンバス、args、`userEvent` が必要です。

### csf-component {#csf-component}

Autodocs とコントロールは `component` からコンポーネントを読みます。`csf` と `csf-strict` にだけ含まれます。

### default-exports {#default-exports}

meta はデフォルトエクスポートです。CSF Factories のファイル（`preview.meta()`）には要りません。ファイルが `./Button` から
`Button` をインポートしていれば、自動修正が `export default { component: Button }` を足します。

### hierarchy-separator {#hierarchy-separator}

タイトルは `/` で区切られます。自動修正は `|` を置き換えます。

### meta-satisfies-type {#meta-satisfies-type}

どの設定にも含まれません。`satisfies Meta<typeof Button>` は `args` のリテラル型を保つので、ストーリーがその型で検査されます。
`as` と型注釈では型が広がります。

### no-redundant-story-name {#no-redundant-story-name}

`export const PrimaryButton = { name: 'Primary Button' }` は、`name` が無くても同じ名前になります。`meta.story({ name })` と
`Primary.storyName = '…'` も報告します。

### no-renderer-packages {#no-renderer-packages}

Soroe では、`Meta`、`StoryObj`、`Preview` を `@soroe/soroe` からインポートします
（[Storybook から移行する](../../migration.md)）。

### no-stories-of {#no-stories-of}

`storiesOf` は Storybook 8 で削除され、Soroe には最初からありません。

### no-title-property-in-meta {#no-title-property-in-meta}

[自動タイトル](../../writing-stories/naming-components-and-hierarchy.md#automatic-titles)だけを使うプロジェクト向けです。

### no-uninstalled-addons {#no-uninstalled-addons}

`soroe.config.*` の `addons`（`defineConfig({ addons })`、普通のオブジェクト、`export const addons`）を読み、それぞれの
パッケージが `./package.json` の `dependencies` か `devDependencies` にあるかを確かめます。ローカルのパスは対象外です。
次のオプションがあります。

```jsonc
{
  "@soroe/no-uninstalled-addons": [
    "error",
    { "packageJsonLocation": "../../package.json", "ignore": ["my-addon"] },
  ],
}
```

### prefer-pascal-case {#prefer-pascal-case}

ストーリーのエクスポートはコンポーネントと同じく PascalCase にします。`excludeStories` で除いたものと `_` で始まるものは、
ストーリーとして扱いません。

### static-csf-properties {#static-csf-properties}

Soroe はストーリーファイルを実行せずにインデックスするので、次のプロパティの値はファイルの中に直接書く必要があります。

- `title` と `id`: 文字列リテラル
- `tags`（meta とストーリー）: 文字列リテラルの配列
- `includeStories` / `excludeStories`: 文字列リテラルの配列か、正規表現リテラル

これらのプロパティを後ろのスプレッド（`...base`）が上書きする可能性があるとき、`.meta()` にオブジェクト以外を渡したとき、
`preview` をプレビューファイル以外からインポートしたとき、ストーリーのタグを代入で設定したとき（`Primary.tags = […]`）も
報告します。

**Storybook との違い**: Storybook のインデクサーは、トップレベルの `const`（`title: TITLE`）、`includeStories` に書いた単独の
文字列、`Primary.tags = [...]` も読みます。Soroe のインデクサーはまだ読めないので、このルールが報告します。

### story-exports {#story-exports}

ストーリーファイルには少なくとも 1 つのストーリーが必要です。`includeStories` / `excludeStories` がすべてを除いている
ときは、そのことがメッセージに出ます。

### use-storybook-expect {#use-storybook-expect}

インタラクションパネルが記録するのは、`@soroe/soroe/test` の `expect` です。

### use-storybook-testing-library {#use-storybook-testing-library}

`@soroe/soroe/test` には、インタラクションパネルが記録できるようにした Testing Library のクエリ、`userEvent`、`waitFor` が
あります。自動修正はインポートを書き換え、デフォルトインポートを名前付きに変えます。

## eslint-plugin-storybook との違い {#differences-from-eslint-plugin-storybook}

- 接頭辞は `@soroe/` です。ルール名・設定・オプション・メッセージは同じで、Storybook のメッセージで `storybook/test` となっている所が
  `@soroe/soroe/test` になります。
- `no-uninstalled-addons` は、`.storybook/main.*` ではなく `soroe.config.*` を調べます。比べるのはパッケージ名なので、
  `@soroe/soroe` があれば `@soroe/soroe/addons/themes` は入っているものとして扱います。
- `await-interactions` はすべてのストーリーファイルで報告します。Storybook のルールは、ファイルの最後のインポートが、
  テストライブラリの `userEvent` か `expect` を読み込んでいるときだけ動きます。
- `static-csf-properties` は、上に書いたとおり Soroe のインデクサーに合わせています。
- Storybook と同じく、MDX ファイルは対象外です。

<!-- translated from: 02585bd76289 -->
