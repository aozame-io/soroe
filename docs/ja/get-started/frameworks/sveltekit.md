# SvelteKit

SvelteKit プロジェクトの Svelte コンポーネントを、モックした `$app/*` モジュールを使って描画します。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { sveltekit } from '@soroe/soroe/sveltekit';

export default defineConfig({ ...sveltekit(), title: 'Sample Blog' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/sveltekit/plugin"]
```

プラグインは `.svelte` ファイルをコンパイルし、`$app/navigation`、`$app/state`、`$app/stores`、`$app/environment`、`$app/env`、
`$app/manifest`、`$app/paths`、`$app/forms` を置き換えます。`$lib` と、`svelte.config.js` の `kit.alias` の項目（SvelteKit の
`'name/*': 'path/*'` の形を含む）を解決します。`$env/static/public` と `$env/dynamic/public` は `.env` の `PUBLIC_*` 変数から
作ります。秘密の値がカタログに入らないように、`$env/*/private` をインポートするとビルドを失敗させます。

SvelteKit 3 の `$app/env/public` には、`src/env.ts` で `public` として宣言した変数が、`schema` で検査された上で入ります。
値はビルド時（または開発サーバーが最初に読んだとき）のものです。`$app/env/private` と `$app/server` をインポートするとビルドが失敗するので、
インポートしているモジュールをモックしてください。

`static/`（`kit.files.assets`）のファイルは、カタログの設定の `staticDirs` のファイルに続いて、ルートから配信されます。

Storybook 11 と同じく、モックはストーリーの `beforeEach` で用意します（`parameters.sveltekit` は無く、設定するとエラーになります）。
すべてのモックは、各ストーリーの前に既定の状態に戻ります。

- `$app/state` の `page`、`navigating`、`updated` には書き込めます。
- `$app/navigation` の関数はすべてスパイで、アクションパネルに `$app/navigation::goto` のように出ます。リンクをクリックしても
  移動せず、`@soroe/soroe/sveltekit/navigation.mock` の `link` を呼びます。新しいウィンドウ（`target="_blank"`）、`download` の
  リンク、修飾キー付きや中ボタンのクリックはブラウザーに任せます。
- `use:enhance` は `method="post"` のフォームを扱います。サーバーの代わりに `@soroe/soroe/sveltekit/forms.mock` の `formAction` を
  呼び、結果に応じて SvelteKit と同じ流れをたどります（成功ならフォームのリセットと `refreshAll()`、`page.form` /
  `page.status`、リダイレクトなら `goto`、`page.error`）。
- `afterNavigate` は、マウントの後に 1 回呼ばれます。`setAfterNavigate()` で、受け取る navigation を設定できます。

```svelte file=src/lib/Subscribe.svelte
<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';

  let message = $state('');
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ result }) => {
      message = result.type === 'success' ? 'Subscribed' : 'Something went wrong';
    }}
>
  <input name="email" type="email" aria-label="Email" />
  <button>Subscribe</button>
  {#if message}<p role="status">{message}</p>{/if}
  <small>{page.url.pathname}</small>
</form>
```

```ts file=src/lib/Subscribe.stories.ts
import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';
import { formAction } from '@soroe/soroe/sveltekit/forms.mock';
import { expect } from '@soroe/soroe/test';

import Subscribe from './Subscribe.svelte';

const meta = {
  component: Subscribe,
  beforeEach: () => {
    page.url = new URL('/newsletter', globalThis.location.origin);
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'a@example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Subscribed');
    await expect(formAction).toHaveBeenCalledOnce();
  },
};

export const Failure: Story = {
  beforeEach: () => {
    formAction.mockResolvedValue({ type: 'failure', status: 400 });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Something went wrong');
  },
};
```

`*.stories.svelte` ファイルに [Svelte でストーリーを書く](./svelte.md#writing-stories-in-svelte)こともできます。`defineMeta` は
`@soroe/soroe/svelte` からインポートします。

## ドキュメントページ {#docs-pages}

ドキュメントページのストーリーは 1 つの document を共有し、`$app/*` のモックも 1 組を共有します。`beforeEach` で
モックを用意するストーリーがあり、ページにほかのストーリーも出るときは、Storybook と同じく、間違った状態で表示されてしまうストーリーの代わりに
`SvelteKitMocksSharedOnDocsPageError` を表示します。そのファイルのストーリーを iframe で描画すれば、それぞれが自分のモックを
持てます。

```ts file=src/lib/Subscribe.docs.stories.ts
import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';

import Subscribe from './Subscribe.svelte';

const meta = {
  component: Subscribe,
  tags: ['autodocs'],
  parameters: { docs: { story: { inline: false, height: '120px' } } },
} satisfies Meta;

export default meta;

export const Newsletter: StoryObj<typeof meta> = {
  beforeEach: () => {
    page.url = new URL('/newsletter', globalThis.location.origin);
  },
};
```

完全なプロジェクトが [`examples/sveltekit`](../../../../examples/sveltekit) にあります。

## 制限 {#limitations}

- `beforeNavigate`、`onNavigate`、`snapshot` はコールバックを受け取りますが、呼び出しません。
- `$env/*/private` は意図的に使えないようにしています。

<!-- translated from: 19108ad5d6e0 -->
