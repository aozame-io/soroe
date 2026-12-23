# Svelte

Svelte 5 のコンポーネント（runes）と `.svelte.ts` モジュールは、プロジェクトの `bunfig.toml` に書いた Bun のバンドラー
プラグインがコンパイルします。

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/plugins/svelte"]
```

`vite.config.*` に `@sveltejs/vite-plugin-svelte` があるプロジェクトでは、この設定は不要です（[Vite を使うプロジェクト](../../configure/vite.md)）。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'svelte', stories: ['src/**/*.stories.{ts,svelte}'] });
```

```json file=package.json
{
  "name": "svelte-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "svelte": "*", "@soroe/soroe": "*" }
}
```

```svelte file=src/components/Counter.svelte
<script lang="ts">
  type Props = { label: string; step?: number; onchange?: (value: number) => void };

  let { label, step = 1, onchange }: Props = $props();
  let count = $state(0);
</script>

<button
  type="button"
  onclick={() => {
    count += step;
    onchange?.(count);
  }}
>
  {label}: {count}
</button>
```

`vite-plugin-svelte` と同じく、パッケージはまず `svelte` のエクスポート条件で解決するので、その条件だけを公開している
コンポーネントライブラリ（`"svelte": "./dist/index.js"`）も動きます。

`<style lang="scss">` などの[スタイルの言語](../../configure/styling-and-css.md#styles-in-vue-and-svelte-components)はコンパイラーを入れれば使えます。

`$props()` の型、その中のコメント、既定値から、[args の表](../../writing-docs/autodocs.md#docgen)とコントロールが作られます。
`<!-- @component -->` のコメントはコンポーネントの説明になります。

TypeScript 向けに、`.svelte` のインポートを 1 回だけ宣言します。

```ts file=src/env.d.ts
declare module '*.svelte' {
  import type { Component } from 'svelte';

  const component: Component<Record<string, unknown>>;
  export default component;
}
```

## Svelte でストーリーを書く {#writing-stories-in-svelte}

_0.0.2 より後に追加（[新着情報](../../whats-new.md)）。_

`*.stories.svelte` ファイルには、Svelte のマークアップでストーリーを書けます。構文は Storybook 11 の Svelte CSF と同じです。
`<script module>` の `defineMeta()` がコンポーネントを記述して `Story` を返し、`<Story>` 要素の 1 つ 1 つがストーリーになります。

```svelte file=src/components/CounterMarkup.stories.svelte
<script module lang="ts">
  import { type Args, defineMeta } from '@soroe/soroe/svelte';
  import { expect, fn } from '@soroe/soroe/test';

  import Counter from './Counter.svelte';

  /** Counts clicks. */
  const { Story } = defineMeta({
    title: 'Components/Counter in Svelte',
    component: Counter,
    tags: ['autodocs'],
    args: { label: 'Clicks', onchange: fn() },
  });
</script>

{#snippet twice(args: Args<typeof Story>)}
  <Counter {...args} />
  <Counter {...args} />
{/snippet}

<Story name="Default" />

<!-- Shown in the docs, above the story. -->
<Story
  name="Big steps"
  args={{ step: 10 }}
  play={async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onchange).toHaveBeenCalledWith(10);
  }}
/>

<Story name="Two of them" template={twice} />

<Story name="Fixed markup" asChild>
  <p>Not affected by args</p>
</Story>
```

- `<Story>` には、`name` か `exportName` と、ストーリーのアノテーション（`args`、`play`、`parameters`、`tags` など）を渡します。
  `name`、`exportName`、`tags` と、meta の `title`、`id`、`tags` は、リテラルで書いてください。インデックスはファイルを実行せずに
  作るためです。
- 子はコンポーネントに渡されます。`asChild` を付けると、子がストーリー全体になります。`template` スニペットは、prop として渡すか `<Story>` の中に書き、
  `args` とストーリーのコンテキストを受け取ります。meta の `render` に渡したスニペットは、自分のスニペットを持たない
  ストーリーに使われます。
- `play` 関数からは画面にあるコンポーネントの状態が見えます。`args` がリアクティブな状態を読んでいれば、コントロールの表示もそれに
  合わせて変わります。
- ドキュメントに出るコードは、書いたマークアップに現在の args を埋め込んだものです。

[CSF Factories](../../writing-stories/csf-factories.md) では、`preview.meta()` から `Story` を受け取ります。そのストーリーでは、
名前を指定して同じファイルの別のストーリーを `extend` することもできます。プレビューファイルでは `@soroe/soroe/svelte` の
`definePreview` を使ってください。

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe/svelte';

export default definePreview({ parameters: { layout: 'centered' } });
```

```svelte file=src/components/CounterFactory.stories.svelte
<script module lang="ts">
  import preview from '../../.soroe/preview';
  import Counter from './Counter.svelte';

  const { Story } = preview.meta({ component: Counter, args: { label: 'Clicks' } });
</script>

<Story name="Big steps" args={{ step: 10 }} />
<Story name="Big and renamed" extend="Big steps" args={{ label: 'Tens' }} />
```

Storybook 11 で削除された構文（`<Meta>`、`<Template>`、`let:args`）には対応していません。
[Vitest プラグイン](../../writing-tests/integrations/vitest.md)は `*.stories.svelte` を実行しないので、`soroe test` でテストして
ください。

## TypeScript でストーリーを書く {#writing-stories-in-typescript}

args はリアクティブな props として渡されるので、コントロールを変えてもコンポーネントの状態は残ります。`render` 関数は
`{ Component, props }` を返します。

```ts file=src/components/Counter.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import Counter from './Counter.svelte';

type Args = { label: string; step: number; onchange: (value: number) => void };

const meta: Meta<Args> = {
  title: 'Components/Counter',
  component: Counter,
  args: { label: 'Clicks', step: 1, onchange: fn() },
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const BigSteps: Story = {
  render: (args) => ({ Component: Counter, props: { ...args, step: 10 } }),
};
```

デコレーターも `{ Component, props }` を返せます。そのコンポーネントはストーリーを `children` スニペットとして受け取り、
`{@render children()}` で配置します。

<!-- translated from: 8f93047e3253 -->
