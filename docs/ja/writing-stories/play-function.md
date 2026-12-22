# play 関数

play 関数はストーリーの描画後に動きます。ユーザーと同じように（入力、クリック、Tab 移動で）コンポーネントを操作し、結果を検証
できます。入力済みのフォームや開いたメニューのように操作が必要な状態を見せるときと、動作をテストするときに使います。同じ play
関数が、カタログ、`soroe test`、Vitest、bun test で動きます。

## play 関数を書く {#writing-a-play-function}

テスト用のヘルパーは `@soroe/soroe/test` にあり、名前は Storybook の `storybook/test` と同じです: `expect`、`fn`、`spyOn`、
`userEvent`、`within`、`screen`、`waitFor`、`fireEvent`、Testing Library のクエリ、`mocked`。Soroe に同梱しているので、ほかに
入れるものはありません。

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const InvalidEmail: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid email');
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const FilledIn: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    await step('Enter credentials', async () => {
      await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
      await userEvent.type(canvas.getByLabelText('Password'), 'correct horse');
    });
    await step('Submit', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    });
    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
    });
  },
};
```

`play` に渡されるコンテキストには、ストーリーのコンテキストのすべてと、次のものがあります。

| フィールド      | 内容                                                                                   |
| --------------- | -------------------------------------------------------------------------------------- |
| `canvas`        | ストーリーのルート要素に結び付いた Testing Library のクエリ（`within(canvasElement)`） |
| `canvasElement` | ストーリーのルート要素                                                                 |
| `userEvent`     | 呼び出しが記録される `userEvent.setup()` のインスタンス                                |
| `step`          | `step(label, fn)` は、インタラクションパネルで呼び出しをラベルの下にまとめる           |
| `mount`         | 呼び出すまで描画を遅らせる（下記）                                                     |
| `args`          | `fn()` のスパイを含む、ストーリーの args                                               |

`userEvent`、`expect`、`fireEvent` の呼び出しには必ず `await` を付けてください。普段はすぐに終わりますが、インタラクションパネルで
ステップ実行している間は、そこで止まって操作を待ちます。

## 要素を探す {#querying-elements}

人に見えるものと一致するクエリを使ってください: `getByRole`、`getByLabelText`、`getByText`。後から現れる要素には `find…` の
クエリか `waitFor` を使います。ストーリーのルートの外に描画されるポータルやダイアログは、`canvas` ではなく `screen`（文書全体）で
探します。

## ストーリーの描画前にコードを実行する {#running-code-before-the-story-renders}

コンテキストから `mount` を取り出すと、`await mount()` を呼ぶまでストーリーは描画されません。その前に書いたコードが先に動くので、
コンポーネントがマウント時に読むモックやストレージをここで用意できます。`mount(<Something />)` は、ストーリーのデコレーターの
中に別のものを描画します。

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {
  play: async ({ mount }) => {
    document.cookie = 'user=; max-age=0';
    const canvas = await mount();
    await expect(canvas.getByText('Hello, guest')).toBeInTheDocument();
  },
};
```

ファイルやプロジェクトのすべてのストーリーで動かす準備には、代わりに `beforeEach` を使います
（[インタラクションテスト](../writing-tests/interaction-testing.md#setup-and-cleanup)）。

## すべてのストーリーで使う play 関数 {#a-play-function-for-every-story}

meta の `play` は、自分の play 関数を持たないファイル内のすべてのストーリーで動きます。play 関数のあるストーリーには `play-fn`
タグが自動で付き、サイドバーのタグの絞り込みがこれを使います。

## 動きを見る {#watching-it-run}

**インタラクション**パネルを開くと、呼び出しが、引数と結果付きで、step の下に入れ子になって並びます。上のボタンで、最初に戻る、
1 つ戻る・進む、最後まで実行する、といった操作ができます。行をクリックするとそこまで巻き戻ります。ストーリーを再マウントし、
その時点まで再生し直します。アサーションが失敗すると、パネルでストーリーに失敗の印が付きます。

すべての play 関数をまとめてテストとして実行する方法は、[インタラクションテスト](../writing-tests/interaction-testing.md)に
あります。

<!-- translated from: 8b40ac4ea42a -->
