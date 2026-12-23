# モジュールのモック

コンポーネントが実際のアプリケーションでしか動かない関数（セッションの読み取り、アナリティクスの送信、SDK の呼び出し）を
インポートしているときは、コンポーネントに手を加えずに、カタログの中でモジュールを置き換えます。Soroe はバンドル時に
インポートを書き換えるので、モックは開発サーバー、静的ビルド、`soroe test` のすべてで使われます。

## モックするモジュールを登録する {#register-the-modules-to-mock}

プレビューファイルで、モジュールの動的 `import()` を渡して `sb.mock()` を呼びます。この呼び出しはカタログのビルド時に読み取られるので、
パスは文字列リテラルで書いてください。

```ts file=.soroe/preview.ts
import { sb, type Preview } from '@soroe/soroe';

// Every exported function becomes a spy that returns undefined
sb.mock(import('../src/lib/session'));
// Spies that still call the real implementation
sb.mock(import('../src/lib/api'), { spy: true });

const preview: Preview = {};
export default preview;
```

`soroe.config.ts` の `mocks` オプションも同じ働きをし、パッケージ名も書けます。

```ts file=soroe.config.ts project=config
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  mocks: ['./src/lib/analytics.ts', { path: './src/lib/api.ts', spy: true }],
});
```

## ストーリーでモックを操作する {#control-the-mock-in-stories}

`mocked()` で型付きのスパイを取り出し、`beforeEach` で動作を設定します。スパイは描画のたびにリセットされるので、どの
ストーリーも初期状態から始まります。

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';

import { getCurrentUser } from '../lib/session';
import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Hello, guest')).toBeInTheDocument();
  },
};

export const SignedIn: Story = {
  beforeEach: () => {
    mocked(getCurrentUser).mockReturnValue({ name: 'Ada' });
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Hello, Ada')).toBeInTheDocument();
  },
};
```

## モックファイル {#mock-files}

自動のスパイの代わりに自分で書いたモジュールを使うには、モジュールの隣の `__mocks__` フォルダに、同じ名前のファイルを
置きます。パッケージの場合は、プロジェクトのルートの `__mocks__/<package name>.ts` を使います。

```ts file=src/lib/__mocks__/analytics.ts project=config
import { fn } from '@soroe/soroe/test';

/** Records events instead of sending them. */
export const track = fn().mockName('track');
```

```tsx file=src/components/TrackedButton.stories.tsx project=config
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { track } from '../lib/analytics';

function TrackedButton() {
  return (
    <button
      type="button"
      onClick={() => {
        track('clicked');
      }}
    >
      Track me
    </button>
  );
}

const meta = { component: TrackedButton } satisfies Meta<typeof TrackedButton>;
export default meta;

export const Click: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(track).toHaveBeenCalledWith('clicked');
  },
};
```

## 知っておくこと {#things-to-know}

- ドキュメントページでは、ストーリーごとのモックが使われるように、ストーリーを 1 つずつ描画します。ただし、モジュールのモックはページに
  1 つしかないので、後で（再描画のときに）読み直した値は最後のストーリーのものになります。
- 開発サーバーは、プロジェクトのプラグインにモックのプラグインを加えた `bunfig.toml` を生成し、それを使って起動し直します。
  元の `bunfig.toml` は変更されません。

<!-- translated from: 417ad5eb1976 -->
